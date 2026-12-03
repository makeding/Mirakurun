/*
   Copyright 2026 huggy

   Licensed under the Apache License, Version 2.0 (the "License");
   you may not use this file except in compliance with the License.
   You may obtain a copy of the License at

       http://www.apache.org/licenses/LICENSE-2.0

   Unless required by applicable law or agreed to in writing, software
   distributed under the License is distributed on an "AS IS" BASIS,
   WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   See the License for the specific language governing permissions and
   limitations under the License.
*/
import { createHash } from "crypto";
import * as apid from "../../api";
import type { GGuideStorageState, GGuideStorageUpdate, ProgramHistory } from "./ProgramHistory";

import { GGuideIndexFact, gguideScope, mergeGGuideIndex, resolveGGuidePrograms } from "./GGuideProgramIndex";
import { GGuideReceptionUpdate, mergeGGuideReception } from "./GGuideReception";

export interface GGuideMaterial {
    asset: apid.GGuideAsset;
    data: Buffer;
}

export const GGUIDE_RETENTION_MS = 7 * 24 * 60 * 60 * 1000;

/** Persistent GGuide library backed by Mirakurun's existing programs.sqlite worker. */
export default class GGuideStore {
    private state: GGuideStorageState = { assets: [], modules: [], moduleReceivedAt: {}, bindings: [] };
    private resolved: { assets: apid.GGuideAsset[]; expiresAt: number; scopeVersion: string } | undefined;
    private ready = false;
    private writer: Promise<void> = Promise.resolve();

    constructor(private readonly history: ProgramHistory, readonly maxBytes: number) {}

    get enabled(): boolean { return this.state.enabled !== false; }
    get lastCollection(): apid.GGuideCollectionResult | undefined { return structuredClone(this.state.lastCollection); }
    get reception(): Required<GGuideReceptionUpdate> {
        return structuredClone(mergeGGuideReception(this.state, {}, Date.now() - GGUIDE_RETENTION_MS));
    }

    get assetCount(): number {
        this.assertReady();
        const cutoff = Date.now() - GGUIDE_RETENTION_MS;
        return this.state.assets.filter(asset => asset.lastReceivedAt > cutoff).length;
    }

    get bindingCount(): number {
        this.assertReady();
        const cutoff = Date.now() - GGUIDE_RETENTION_MS;
        return this.state.bindings.filter(binding => binding.lastReceivedAt > cutoff).length;
    }

    async init(): Promise<void> {
        this.apply(await this.history.gguideOpen(this.maxBytes));
        this.ready = true;
    }

    list(canonicalScope: (scope: string) => string = scope => scope): apid.GGuideAsset[] {
        this.assertReady();
        const now = Date.now();
        const scopes = new Set<string>();
        for (const fact of this.state.programIndex || []) { scopes.add(fact.scope); }
        for (const binding of this.state.bindings) { scopes.add(gguideScope(binding)); }
        const canonicalScopes = new Map([...scopes].sort().map(scope => [scope, canonicalScope(scope)]));
        const scopeVersion = JSON.stringify([...canonicalScopes]);
        if (this.resolved && now < this.resolved.expiresAt && this.resolved.scopeVersion === scopeVersion) {
            return structuredClone(this.resolved.assets);
        }
        const cutoff = now - GGUIDE_RETENTION_MS;
        const bindings = this.bindings();
        const facts = (this.state.programIndex || []).filter(fact => fact.receivedAt > cutoff);
        const assets = resolveGGuidePrograms(structuredClone(this.state.assets.filter(asset => asset.lastReceivedAt > cutoff)),
            bindings, facts, scope => canonicalScopes.get(scope));
        const advertisements = new Map<string, apid.GGuideBinding>();
        for (const binding of bindings) {
            if (binding.kind !== "nap") { continue; }
            const id = JSON.stringify([canonicalScopes.get(gguideScope(binding)), binding.objectId]);
            const previous = advertisements.get(id);
            if (previous) { previous.members = mergeMembers(previous.members, binding.members); } else {
                advertisements.set(id, structuredClone(binding));
            }
        }
        for (const asset of assets) {
            asset.advertisements = [];
            for (const binding of advertisements.values()) {
                if (!binding.members.some(member => member.assetId === asset.id)) { continue; }
                for (const member of binding.members) {
                    if (member.role !== "detailText" || !member.text) { continue; }
                    if (!asset.advertisements.some(detail => detail.objectId === binding.objectId && detail.text === member.text)) {
                        asset.advertisements.push({ objectId: binding.objectId, text: member.text });
                    }
                }
            }
        }
        let expiresAt = Infinity;
        for (const asset of assets) { expiresAt = Math.min(expiresAt, asset.lastReceivedAt + GGUIDE_RETENTION_MS); }
        for (const binding of bindings) { expiresAt = Math.min(expiresAt, binding.lastReceivedAt + GGUIDE_RETENTION_MS); }
        for (const fact of facts) { expiresAt = Math.min(expiresAt, fact.receivedAt + GGUIDE_RETENTION_MS); }
        this.resolved = { assets, expiresAt, scopeVersion };
        return structuredClone(assets);
    }

    bindings(): apid.GGuideBinding[] {
        this.assertReady();
        return structuredClone(this.state.bindings.filter(binding => binding.lastReceivedAt > Date.now() - GGUIDE_RETENTION_MS));
    }

    async read(id: string): Promise<GGuideMaterial | undefined> {
        this.assertReady();
        return (await this.history.gguideRead(id)) || undefined;
    }

    async prune(now = Date.now()): Promise<void> {
        return this.exclusive(async () => this.apply(await this.history.gguidePrune(now)));
    }

    async save(materials: GGuideMaterial[], modules: Map<string, Buffer>, result: apid.GGuideCollectionResult | undefined,
        bindings: apid.GGuideBinding[] = [], programIndex: GGuideIndexFact[] = [], reception: GGuideReceptionUpdate = {}): Promise<void> {
        return this.exclusive(async () => this.applyUpdate(await this.history.gguideSave({
            materials, modules: [...modules], result, bindings, programIndex, ...reception, maxBytes: this.maxBytes
        })));
    }

    async setEnabled(enabled: boolean): Promise<void> {
        return this.exclusive(async () => this.apply(await this.history.gguideSetEnabled(enabled)));
    }

    async clear(): Promise<void> {
        return this.exclusive(async () => this.apply(await this.history.gguideClear()));
    }

    async flush(): Promise<void> { await this.writer; }

    private exclusive(fn: () => Promise<void>): Promise<void> {
        const operation = this.writer.then(fn);
        this.writer = operation.catch(() => undefined);
        return operation;
    }

    private apply(state: GGuideStorageState): void {
        // Worker replies already have exclusive ownership through postMessage.
        this.state = state;
        this.resolved = undefined;
    }
    private applyUpdate(update: GGuideStorageUpdate): void {
        const assets = new Map(this.state.assets.map(asset => [asset.id, asset]));
        const bindings = new Map(this.state.bindings.map(binding => [binding.id, binding]));
        for (const asset of update.assets) { assets.set(asset.id, asset); }
        for (const binding of update.bindings) { bindings.set(binding.id, binding); }
        this.state.assets = [...assets.values()].sort((a, b) => a.id.localeCompare(b.id));
        this.state.bindings = [...bindings.values()].sort((a, b) => a.id.localeCompare(b.id));
        for (const id of update.modules) {
            if (!this.state.modules.includes(id)) { this.state.modules.push(id); }
            this.state.moduleReceivedAt[id] = Math.max(this.state.moduleReceivedAt[id] || 0, update.moduleReceivedAt[id]);
        }
        if (update.programIndex?.length) {
            this.state.programIndex = mergeGGuideIndex(this.state.programIndex || [], update.programIndex, update.cutoff);
        }
        if (update.lastCollection) { this.state.lastCollection = update.lastCollection; }
        if (update.receptionPlans?.length || update.receptionProgress?.length) {
            Object.assign(this.state, mergeGGuideReception(this.state, update, update.cutoff));
        }
        this.resolved = undefined;
    }
    private assertReady(): void { if (!this.ready) { throw new Error("GGuide storage unavailable"); } }
}

export function digest(data: Buffer): string {
    return createHash("sha256").update(data).digest("hex");
}

/** OBJ12 index and media payload arrive in separate modules. */
export function mergeMembers(old: apid.GGuideBindingMember[], incoming: apid.GGuideBindingMember[]): apid.GGuideBindingMember[] {
    const members = structuredClone(old);
    for (const member of incoming) {
        const previous = members.find(item => item.role === member.role && (item.order ?? 0) === (member.order ?? 0));
        if (previous) { Object.assign(previous, member); } else { members.push(structuredClone(member)); }
    }
    return members;
}
