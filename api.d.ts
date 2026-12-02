/*
   Copyright 2016 kanreisa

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

export interface Error {
    code?: number;
    reason?: string;
    errors?: ErrorOfOpenAPI[];
}

export interface ErrorOfOpenAPI {
    errorCode?: string;
    message?: string;
    location?: string;
}

export type ProgramId = number;

export type EventId = number;

export type ServiceId = number;

export type NetworkId = number;

export type StreamId = number;

export type ServiceItemId = number;

export type UnixtimeMS = number;

export interface Channel {
    type: ChannelType;
    channel: string;
    name?: string;
    route?: ChannelRoute;
    tsmfRelTs?: number;
    tsmfGroupId?: number;
    isMultiCarrier?: boolean;
    commandVars?: Record<string, string | number>;
    allowedTuners?: string[];
    services?: Service[];
}

export type ChannelType = "GR" | "GR-ALT" | "BS" | "CS" | "SKY" | "BS4K";

/** Physical delivery route, used when a tuner supports more than one route. */
export type ChannelRoute = "TER" | "SAT" | "CATV" | "HIKARI";

/** Container returned by a stream endpoint. */
export type StreamFormat = "ts" | "tlv";

export interface StreamID {
    networkId: NetworkId;
    streamId: StreamId;
    streamFormat?: StreamFormat;
    channels: Channel[];
}

export interface Service {
    id: ServiceItemId;
    serviceId: ServiceId;
    networkId: NetworkId;
    /** Missing for services discovered before the stream ID was available. */
    streamId?: StreamId;
    tsmfRelTs?: number;
    name: string;
    type: number;
    logoId?: number;
    hasLogoData?: boolean;
    remoteControlKeyId?: number;
    epgReady?: boolean;
    epgUpdatedAt?: number;
    channel?: Channel;
    /** All channel aliases known for this service, including `channel`. */
    channels?: Channel[];
}

export interface Program {
    id: ProgramId;
    eventId: EventId;
    serviceId: ServiceId;
    networkId: NetworkId;
    startAt: UnixtimeMS;
    duration: number;
    isFree: boolean;

    name?: string;
    description?: string;
    genres?: ProgramGenre[];
    video?: ProgramVideo;
    audios?: ProgramAudio[];

    series?: ProgramSeries;

    extended?: {
        [description: string]: string;
    };

    relatedItems?: ProgramRelatedItem[];
}

export interface ProgramHistoryItem {
    historyId: string;
    program: Program;
    status: "active" | "archived" | "removed";
    firstObservedAt: UnixtimeMS;
    lastObservedAt: UnixtimeMS;
    revision: number;
}

export interface ProgramHistoryRevision {
    historyId: string;
    revision: number;
    observedAt: UnixtimeMS;
    changeType: "create" | "update" | "remove" | "restore" | "archive";
    reason?: string;
    program: Program;
}

export interface ProgramHistoryPage {
    items: ProgramHistoryItem[];
    nextCursor: string | null;
}

export interface ProgramHistoryRevisionPage {
    items: ProgramHistoryRevision[];
    nextCursor: string | null;
}

export interface ProgramGenre {
    lv1: number;
    lv2: number;
    un1: number;
    un2: number;
}

export interface ProgramVideo {
    type: ProgramVideoType;
    resolution: ProgramVideoResolution;
    streamContent: number;
    componentType: number;
    frameRate?: ProgramVideoFrameRate;
    transferCharacteristics?: ProgramVideoTransferCharacteristics;
}

export type ProgramVideoFrameRate = "15" | "23.976" | "24" | "25" | "29.97" | "30" | "50" | "59.94" | "60" | "100" | "119.88" | "120";
export type ProgramVideoTransferCharacteristics = "bt709" | "iec61966" | "bt2020" | "bt2100-pq" | "bt2100-hlg";

export type ProgramVideoType = "mpeg2" | "h.264" | "h.265";

export type ProgramVideoResolution = (
    "240p" |
    "480i" |
    "480p" |
    "720p" |
    "1080i" |
    "1080p" |
    "2160p" |
    "4320p"
);

export interface ProgramAudio {
    /** component_type
     * - 0x01 - 1/0 mode (single-mono)
     * - 0x02 - 1/0 + 1/0 mode (dual-mono)
     * - 0x03 - 2/0 mode (stereo)
     * - 0x07 - 3/1 mode
     * - 0x08 - 3/2 mode
     * - 0x09 - 3/2 + LFE mode
     */
    componentType: number;
    componentTag: number;
    isMain: boolean;
    samplingRate: ProgramAudioSamplingRate;
    /** ISO_639_language_code, ISO_639_language_code_2
     * - this `#length` will `2` if dual-mono multi-lingual.
     */
    langs: ProgramAudioLanguageCode[];
}

export type ProgramAudioSamplingRate = (
    16000 |
    22050 |
    24000 |
    32000 |
    44100 |
    48000
);

export type ProgramAudioLanguageCode = (
    "jpn" |
    "eng" |
    "deu" |
    "fra" |
    "ita" |
    "rus" |
    "zho" |
    "kor" |
    "spa" |
    "etc"
);

export interface ProgramSeries {
    id: number;
    repeat: number;
    pattern: number;
    expiresAt: number;
    episode: number;
    lastEpisode: number;
    name: string;
}

export type ProgramRelatedItemType = "shared" | "relay" | "movement";

export interface ProgramRelatedItem {
    type: ProgramRelatedItemType;
    networkId?: number;
    serviceId: number;
    eventId: number;
}

export interface TunerDevice {
    index: number;
    name: string;
    types: ChannelType[];
    routes?: ChannelRoute[];
    command: string;
    pid: number | null;
    users: TunerUser[];
    isAvailable: boolean;
    isRemote: boolean;
    isFree: boolean;
    isUsing: boolean;
    isFault: boolean;
}

export interface TunerUser {
    id: string;
    priority: number;
    agent?: string;
    url?: string;
    disableDecoder?: boolean;
    outputFormat?: StreamFormat;
    streamSetting?: StreamSetting;
    streamInfo?: StreamInfo;
}

interface StreamSetting {
    channel: ConfigChannelsItem;
    networkId?: number;
    streamId?: StreamId;
    streamFormat?: StreamFormat;
    serviceId?: number;
    eventId?: number;
    noProvide?: boolean;
    parseNIT?: boolean;
    parseSDT?: boolean;
    parseEIT?: boolean;
}

export interface StreamInfo {
    [PID: string]: StreamInfoEntry;
}

export interface StreamInfoEntry {
    packet: number;
    drop: number;
    measurement?: StreamMeasurement;
}

export interface StreamMeasurement {
    method: "mmtp-packet-sequence-estimate";
    measuredPackets: number;
    comparedPackets: number;
    baselinePackets: number;
    unavailablePackets: number;
    duplicatePackets: number;
    reorderedPackets: number;
    resyncPackets: number;
}

export interface TunerProcess {
    pid: number | null;
}

export interface JobScheduleItem {
    key: string;
    schedule: string;
    job: Pick<JobItem, "key" | "name">;
}

export interface JobItem {
    key: string;
    name: string;
    id: string;
    status: "queued" | "standby" | "running" | "finished";
    retryCount: number;

    isRerunnable?: boolean;
    retryOnAbort?: boolean;
    retryOnFail?: boolean;
    retryMax?: number;
    retryDelay?: number;

    isAborting: boolean;
    hasAborted?: boolean;
    hasSkipped?: boolean;
    hasFailed?: boolean;
    error?: string;

    createdAt: number;
    updatedAt: number;
    startedAt?: number;
    finishedAt?: number;
    duration?: number;
}

export interface Event<T = any> {
    resource: EventResource;
    type: EventType;
    data: T;
    time: UnixtimeMS;
}

export type EventResource = "program" | "service" | "tuner" | "job" | "job_schedule";

export type EventType = "create" | "update" | "remove";

export interface TLVStreamProtection {
    maxBufferBytes?: number;
    startupTimeoutMs?: number;
    sourceTimeoutMs?: number;
    stallTimeoutMs?: number;
    outputTimeoutMs?: number;
    drainTimeoutMs?: number;
}

export interface StreamFailure {
    id: string;
    at: number;
    requestId?: string;
    channel: string;
    serviceId?: number;
    stage: string;
    code: string;
    reason: string;
    inputBytes: number;
    outputBytes: number;
    lastInputAt?: number;
    lastOutputAt?: number;
    exitCode?: number;
    signal?: string;
    stderr: string;
}

export interface ConfigServer {
    tlvStreamProtection?: TLVStreamProtection;
    path?: string;
    port?: number;
    hostname?: string;
    disableIPv6?: boolean;
    logLevel?: LogLevel;
    maxLogHistory?: number;
    jobMaxRunning?: number;
    jobMaxStandby?: number;
    maxBufferBytesBeforeReady?: number;
    eventEndTimeout?: number;
    programGCJobSchedule?: string;
    programHistoryRetentionDays?: number;
    gguideDurationSeconds?: number;
    /** Default auto follows broadcast reception plans; cron overrides timing; empty disables automatic collection. */
    gguideSchedule?: string;
    gguidePassive?: boolean;
    gguidePreserveModules?: boolean;
    gguideMaxStorageBytes?: number;
    epgGatheringJobSchedule?: string;
    epgRetrievalTime?: number;
    logoDataInterval?: number;
    tunerHandoff?: {
        enabled?: boolean;
        warmupMs?: number;
        maxBufferMs?: number;
        switchMarginMs?: number;
        syncTimeoutMs?: number;
    };
    disableEITParsing?: boolean;
    disableTlvStreamStats?: boolean;
    disableWebUI?: boolean;
    allowIPv4CidrRanges?: string[];
    allowIPv6CidrRanges?: string[];
    allowOrigins: string[];
    allowPNA: boolean;
    tsplayEndpoint: string;
    /** Default for native TLV inputs when the client omits `format` (defaults to `tlv`). */
    defaultTlvStreamFormat?: StreamFormat;
}

/**
 * FATAL: -1
 * ERROR: 0
 * WARN: 1
 * INFO: 2
 * DEBUG: 3
 */
export type LogLevel = -1 | 0 | 1 | 2 | 3;

export type ConfigTuners = ConfigTunersItem[];

export interface ConfigTunersItem {
    /** Optional shared reception source. Defaults to local/remote endpoint and delivery route. */
    group?: string;
    /** tuner name for identifying. */
    name: string;
    /** channel type. */
    types: ChannelType[];
    /** Optional physical delivery routes accepted by this tuner. */
    routes?: ChannelRoute[];
    /** [chardev][dvb] command to get TS. */
    command?: string;
    /** [chardev][dvb] command to get BS4K/MMTS. Falls back to `command` when omitted. */
    commandBS4K?: string;
    /** Enable driver-based Linux DVB frontend selection. */
    dvbAutoDiscovery?: boolean;
    /** Optional /dev/dvb/adapterN/frontendM pin; empty selects a compatible free frontend. */
    dvbFrontendPath?: string;
    /** Run dvbv5-zap as a process instead of tuning the DVB device directly. */
    disableDvbDirect?: boolean;
    /** [dvb] dvr adapter device path */
    dvbDevicePath?: string;
    /** Optional device path checked before starting this tuner. Falls back to dvbDevicePath when omitted. */
    checkDevicePath?: string;
    /** Seconds to deprioritize a failed tuner within one acquisition session only. */
    cooldownSeconds?: number;
    /** [remote] specify to use remote Mirakurun host like as `192.168.1.x`. */
    remoteMirakurunHost?: string;
    /** [remote] specify to use remote Mirakurun port number (default: 40772). */
    remoteMirakurunPort?: number;
    /** [remote] `true` to use remote decoder. `false` to use local decoder. (if decoder specified) */
    remoteMirakurunDecoder?: boolean;
    /** [remote] `true` to allow the upstream Mirakurun to select another remote tuner. Default: `false`. */
    remoteMirakurunAllowNested?: boolean;
    /** CAS processor command if needed. */
    decoder?: string;
    /** MMTS processor command for BS4K if needed. */
    mmtsDecoder?: string;
    /** B61 descrambler for TLV input. It preserves the TLV container. */
    tlvDecoder?: string;
    /** Converts TLV input to MPEG-TS (for example, `dantto4k - -`). */
    tlvToTsDecoder?: string;
    /** `true` to **disable** this tuner. */
    isDisabled?: boolean;
}

export type ConfigChannels = ConfigChannelsItem[];

export interface ConfigChannelsItem {
    name: string;
    type: ChannelType;
    /** Physical delivery route used to select compatible tuners. */
    route?: ChannelRoute;
    /** passed to tuning command */
    channel: string;
    serviceId?: number;
    /** TSMF (MPEG-TS Multi Frame) relative TS number config for CATV */
    tsmfRelTs?: number;
    /** TSMF bonded-carrier group ID, learned or explicitly configured. */
    tsmfGroupId?: number;
    /**
     * passed to tuning command variables.
     * @example { "freq": 123456, "polarity": "H", "space": 6, "extra-args": "..." }
     */
    commandVars?: Record<string, string | number>;
    /** specify tuner names that can be used for this channel. if not specified, any tuner with matching type will be used. */
    allowedTuners?: string[];
    isDisabled?: boolean;
    /** @deprecated typo of "satellite". */
    readonly satelite?: string;
    /** @deprecated from 4.0.0, use `commandVars` instead. */
    readonly satellite?: string;
    /** @deprecated from 4.0.0, use `commandVars` instead. */
    readonly space?: number;
    /** @deprecated from 4.0.0, use `commandVars` instead. */
    readonly freq?: number;
    /** @deprecated from 4.0.0, use `commandVars` instead. */
    readonly polarity?: "H" | "V";
}

export interface ChannelScanStatus {
    isScanning: boolean;
    status: ChannelScanPhase;
    type?: ChannelType;
    dryRun?: boolean;
    progress?: number;
    currentChannel?: string;
    scanLog?: string[];
    newCount?: number;
    takeoverCount?: number;
    result?: ConfigChannelsItem[];
    startTime?: number;
    updateTime?: number;
}

export type ChannelScanMode = "Channel" | "Service";

export type ChannelScanPhase = (
    "not_started" |
    "scanning" |
    "completed" |
    "cancelled" |
    "error"
);

export type ChannelScanStep = (
    "started" |
    "scanning_channel" |
    "takeover" |
    "skipped" |
    "services_found" |
    "channels_found" |
    "error"
);

export type ChannelScanResultType = (
    "summary" |
    "summary_new" |
    "summary_takeover" |
    "restart_required" |
    "final_result"
);

export interface Version {
    current: string;
    latest: string;
}

export interface Status {
    time: number;
    version: string;
    process: {
        arch: string;
        platform: string;
        versions: any;
        env: any;
        pid: number;
        memoryUsage: NodeJS.MemoryUsage;
    };
    epg: {
        gatheringNetworks: NetworkId[];
        storedEvents: number;
    };
    rpcCount: number;
    streamCount: {
        tunerDevice: number;
        tsFilter: number;
        decoder: number;
    };
    errorCount: {
        uncaughtException: number;
        unhandledRejection: number;
        bufferOverflow: number;
        tunerDeviceRespawn: number;
        decoderRespawn: number;
    };
    timerAccuracy: {
        last: number;
        m1: {
            avg: number;
            min: number;
            max: number;
        };
        m5: {
            avg: number;
            min: number;
            max: number;
        };
        m15: {
            avg: number;
            min: number;
            max: number;
        };
    };
}

/** Collected broadcast image and its explicit channel associations. */
export interface GGuideSource {
    channelType: ChannelType;
    channel: string;
    serviceId: number;
    pid: number;
    downloadId: number;
    moduleId: number;
    moduleVersion: number;
    moduleHash: string;
    moduleName?: string;
    recordOffset: number;
    imageOffset: number;
    recordType: number;
    metadataHex: string;
    firstReceivedAt: number;
    lastReceivedAt: number;
}

export interface GGuideProgram {
    programGgid: string;
    networkId: number;
    serviceId: number;
    channelName?: string;
    name?: string;
    startAt?: number;
    duration?: number;
    programId?: ProgramId;
    eventId?: EventId;
    description?: string;
    extended?: Program["extended"];
    program?: Program;
}

export interface GGuideAsset {
    id: string;
    mimeType: "image/png" | "image/jpeg";
    width: number;
    height: number;
    size: number;
    displayable: boolean;
    unsupportedReason?: string;
    displayEligibility: "unknown";
    firstReceivedAt: number;
    lastReceivedAt: number;
    sources: GGuideSource[];
    programs?: GGuideProgram[];
    advertisements?: GGuideAdvertisement[];
}

export interface GGuideAdvertisement {
    objectId: number;
    text: string;
}

export interface GGuideBindingMember {
    objectId?: number;
    role: "top" | "detailImage" | "detailText" | "topAnimation" | "frame" | "media";
    assetId?: string;
    uri?: string;
    text?: string;
    mimeType?: string;
    imageOffset?: number;
    order?: number;
}

export interface GGuideBinding {
    id: string;
    kind: "nap" | "pap" | "obj12";
    objectId: number;
    channelType: ChannelType;
    channel: string;
    serviceId: number;
    members: GGuideBindingMember[];
    startRaw?: number;
    endRaw?: number;
    rawControls?: string;
    firstReceivedAt: number;
    lastReceivedAt: number;
}

export interface GGuideCollectionRequest {
    channelType: ChannelType;
    channel: string;
    serviceId?: number;
    durationSeconds?: number;
}

export interface GGuideCollectionResult extends GGuideCollectionRequest {
    startedAt: number;
    finishedAt: number;
    status: "completed" | "failed" | "aborted";
    assetCount: number;
    moduleCount: number;
    error?: string;
}

export interface GGuideStatus {
    enabled: boolean;
    retentionDays: number;
    schedule?: string;
    targets: GGuideCollectionRequest[];
    passiveEnabled: boolean;
    passiveCollections: number;
    bindingCount: number;
    available: boolean;
    keyConfigured: boolean;
    collecting: boolean;
    preserveModules: boolean;
    maxStorageBytes: number;
    assetCount: number;
    lastCollection?: GGuideCollectionResult;
    error?: string;
}
