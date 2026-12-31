import type {
    CompetitionSummary,
    MeResponse,
    ProviderCompetition,
    ProviderCompetitionRoundsResponse,
    ProviderCompetitionsResponse,
    ProviderEvent,
    ProviderMeResponse,
    ProviderRound,
    ProviderScrambleProgram,
    ScrambleProgramInfo,
    Wcif,
    WcifEvent,
    WcifExtension,
    WcifRound,
} from "./cubingrf.schemas";

export const WCIF_FORMAT_VERSION = "2.2";

export const SHEET_COPY_COUNT_EXTENSION =
    "org.worldcubeassociation.tnoodle.SheetCopyCount";
export const MULTI_SCRAMBLE_COUNT_EXTENSION =
    "org.worldcubeassociation.tnoodle.MultiScrambleCount";

export const MBLD_DEFAULT_CUBES = 35;
export const MAX_SCRAMBLE_SET_COUNT = 26;

const SUPPORTED_EVENTS = new Set([
    "333",
    "222",
    "444",
    "555",
    "666",
    "777",
    "333bf",
    "333fm",
    "333oh",
    "clock",
    "fto",
    "minx",
    "pyram",
    "skewb",
    "sq1",
    "444bf",
    "555bf",
    "333mbf",
]);

const FORMAT_MAP: Record<string, string> = {
    Ao5: "a",
    "Bo2/Ao5": "a",
    Mo3: "m",
    "Bo1/Mo3": "m",
    "Bo2/Mo3": "m",
    Bo5: "5",
    Bo3: "3",
    "Bo1/Bo3": "3",
    "Bo2/Bo3": "3",
    Bo2: "2",
    "Bo1/Bo2": "2",
    Bo1: "1",
};

let serverUrl =
    import.meta.env.VITE_CUBINGRF_ORIGIN || "https://cubingrf.org";
let bearerToken: string | undefined;

const officialById: Record<string, boolean> = {};

export function configure(options: {
    serverUrl?: string;
    bearer?: string;
}): void {
    if (options.serverUrl !== undefined) {
        serverUrl = options.serverUrl;
    }

    if (options.bearer !== undefined) {
        bearerToken = options.bearer;
    }
}

export function getProviderOrigin(): string {
    return serverUrl;
}

export function isCompetitionOfficial(competitionId: string): boolean {
    return officialById[competitionId] ?? false;
}

async function request<T>(path: string, authenticated: boolean): Promise<T> {
    const headers: Record<string, string> = {
        Accept: "application/json",
    };

    if (authenticated && bearerToken) {
        headers.Authorization = `Bearer ${bearerToken}`;
    }

    const response = await fetch(serverUrl.replace(/\/$/, "") + path, {
        headers,
    });

    if (!response.ok) {
        throw new Error(`Provider request failed (${response.status}): ${path}`);
    }

    return (await response.json()) as T;
}

export function mapRoundToWcif(
    providerRound: ProviderRound,
    tcEventId: string,
): WcifRound | null {
    const format = FORMAT_MAP[providerRound.format];

    if (!format) {
        return null;
    }

    const extensions: WcifExtension[] = [
        {
            id: SHEET_COPY_COUNT_EXTENSION,
            specUrl: "",
            data: { numCopies: 1 },
        },
    ];

    if (tcEventId === "333mbf") {
        extensions.push({
            id: MULTI_SCRAMBLE_COUNT_EXTENSION,
            specUrl: "",
            data: { requestedScrambles: MBLD_DEFAULT_CUBES },
        });
    }

    return {
        id: `${tcEventId}-r${providerRound.round_number}`,
        format,
        scrambleSetCount: Math.min(
            Math.max(1, Math.round(providerRound.scramble_set_count)),
            MAX_SCRAMBLE_SET_COUNT,
        ),
        ...(providerRound.time_limit !== null
            ? { timeLimit: providerRound.time_limit }
            : {}),
        extensions,
    };
}

export function mapEventToWcif(providerEvent: ProviderEvent): WcifEvent {
    const tcEventId = providerEvent.id;

    if (!SUPPORTED_EVENTS.has(tcEventId)) {
        return { id: tcEventId, rounds: [], extensions: [] };
    }

    const rounds = providerEvent.rounds
        .map((round) => mapRoundToWcif(round, tcEventId))
        .filter((round): round is WcifRound => round !== null);

    return {
        id: tcEventId,
        rounds,
        extensions: [],
    };
}

export function mapRoundsToWcif(
    competition: ProviderCompetition,
    data: ProviderCompetitionRoundsResponse,
): Wcif {
    return {
        id: competition.id,
        formatVersion: WCIF_FORMAT_VERSION,
        name: competition.name,
        shortName: competition.name,
        events: data.events.map(mapEventToWcif),
        persons: [],
        schedule: { numberOfDays: 0, venues: [] },
        extensions: [],
    };
}

export async function getMe(): Promise<MeResponse> {
    const data = await request<ProviderMeResponse>("/api/tnoodle/me", true);

    return {
        me: {
            name: data.user.name,
            wca_id: data.user.wca_id ?? "",
        },
    };
}

export async function getCompetitions(): Promise<CompetitionSummary[]> {
    const data = await request<ProviderCompetitionsResponse>(
        "/api/tnoodle/competitions?managed_by_me=true",
        true,
    );

    const competitions = data.competitions.map((competition) => {
        officialById[competition.id] = competition.official;

        return { id: competition.id, name: competition.name };
    });

    return competitions;
}

export async function getScrambleProgram(): Promise<ScrambleProgramInfo> {
    const data = await request<ProviderScrambleProgram>(
        "/api/tnoodle/scramble-program",
        false,
    );

    return {
        current: data.current,
        allowed: data.allowed,
        publicKeyBytes: data.public_key_bytes,
        history: data.history,
    };
}

export async function loadWcif(competitionId: string): Promise<{
    wcif: Wcif;
    official: boolean;
}> {
    const data = await request<ProviderCompetitionRoundsResponse>(
        `/api/tnoodle/competitions/${encodeURIComponent(competitionId)}/rounds`,
        true,
    );

    officialById[data.competition.id] = data.official;

    return {
        wcif: mapRoundsToWcif(data.competition, data),
        official: data.official,
    };
}

export async function getWcif(competitionId: string): Promise<Wcif> {
    return (await loadWcif(competitionId)).wcif;
}
