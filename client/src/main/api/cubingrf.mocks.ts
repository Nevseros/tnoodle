import { http, HttpResponse } from "msw";

import type {
    CompetitionSummary,
    ProviderCompetition,
    ProviderCompetitionRoundsResponse,
    ProviderEvent,
    ProviderMeResponse,
    ProviderRound,
    ProviderScrambleProgram,
    ScrambleProgramVersion,
    User,
    Wcif,
    WcifEvent,
    WcifExtension,
    WcifPerson,
    WcifPersonalBest,
    WcifRegistration,
    WcifRound,
    WcifSchedule,
} from "./cubingrf.schemas";

export function createUser(overrides?: Partial<User>): User {
    return {
        name: "John Doe",
        wca_id: "2003DOEJ01",
        ...overrides,
    };
}

export function createMeResponse(
    overrides?: Partial<ProviderMeResponse>,
): ProviderMeResponse {
    return {
        user: {
            id: "1",
            name: "John Doe",
            email: "john.doe@example.com",
            wca_id: "2003DOEJ01",
            rsf_id: "john.doe",
        },
        ...overrides,
    };
}

export function createScrambleProgramVersion(
    overrides?: Partial<ScrambleProgramVersion>,
): ScrambleProgramVersion {
    return {
        name: "TNoodle-WCA-1.2.3",
        information: "https://cubingrf.org/scrambles",
        download: "https://cubingrf.org/scrambles/tnoodle.jar",
        ...overrides,
    };
}

export function createScrambleProgramInfo(
    overrides?: Partial<ProviderScrambleProgram>,
): ProviderScrambleProgram {
    return {
        current: {
            name: "TNoodle-WCA-1.2.3",
            information: "https://cubingrf.org/scrambles",
            download: "https://cubingrf.org/scrambles/tnoodle.jar",
        },
        allowed: ["TNoodle-WCA-1.2.3"],
        public_key_bytes: "dG5vb2RsZQ==",
        history: ["TNoodle-WCA-0.0.1", "TNoodle-WCA-1.0.0", "TNoodle-WCA-1.2.3"],
        ...overrides,
    };
}

export function createCompetitionSummary(
    overrides?: Partial<CompetitionSummary>,
): CompetitionSummary {
    return {
        id: "Worlds2026",
        name: "World Championship 2026",
        ...overrides,
    };
}

export function createWcifExtension(
    overrides?: Partial<WcifExtension>,
): WcifExtension {
    return {
        id: "string",
        specUrl: "",
        data: { key: null },
        ...overrides,
    };
}

export function createWcifRound(
    overrides?: Partial<WcifRound>,
): WcifRound {
    return {
        id: "string",
        format: "string",
        scrambleSetCount: 0,
        timeLimit: 0,
        extensions: [createWcifExtension()],
        ...overrides,
    };
}

export function createWcifEvent(
    overrides?: Partial<WcifEvent>,
): WcifEvent {
    return {
        id: "string",
        rounds: [createWcifRound()],
        extensions: [createWcifExtension()],
        ...overrides,
    };
}

export function createWcifRegistration(
    overrides?: Partial<WcifRegistration>,
): WcifRegistration {
    return {
        status: "accepted",
        ...overrides,
    };
}

export function createWcifPersonalBest(
    overrides?: Partial<WcifPersonalBest>,
): WcifPersonalBest {
    return {
        eventId: "string",
        value: 0,
        ...overrides,
    };
}

export function createWcifPerson(
    overrides?: Partial<WcifPerson>,
): WcifPerson {
    return {
        name: "string",
        registration: { status: "accepted" },
        countryIso2: "string",
        personalBests: [createWcifPersonalBest()],
        ...overrides,
    };
}

export function createWcifSchedule(
    overrides?: Partial<WcifSchedule>,
): WcifSchedule {
    return {
        numberOfDays: 0,
        venues: [null],
        ...overrides,
    };
}

export function createWcif(overrides?: Partial<Wcif>): Wcif {
    return {
        id: "string",
        formatVersion: "string",
        name: "string",
        shortName: "string",
        events: [createWcifEvent()],
        persons: [createWcifPerson()],
        schedule: createWcifSchedule(),
        extensions: [createWcifExtension()],
        ...overrides,
    };
}

const REVERSE_FORMATS: Record<string, string> = {
    a: "Ao5",
    m: "Mo3",
    "5": "Bo5",
    "3": "Bo3",
    "2": "Bo2",
    "1": "Bo1",
};

export function toProviderCompetition(wcif: Wcif): ProviderCompetition {
    return {
        id: wcif.id,
        name: wcif.name,
        start_date: null,
        end_date: null,
        status: 30,
        type: "rsf",
        rounds_count: wcif.events.reduce(
            (total, event) => total + event.rounds.length,
            0,
        ),
        official: true,
    };
}

export function toProviderRoundsResponse(
    wcif: Wcif,
): ProviderCompetitionRoundsResponse {
    const events: ProviderEvent[] = wcif.events.map((event) => {
        const eventCode = event.id;

        const rounds: ProviderRound[] = event.rounds.map((round) => {
            const roundNumber = Number(round.id.split("-r")[1] ?? 1);

            return {
                id: round.id,
                event_code: eventCode,
                round_number: roundNumber,
                format: REVERSE_FORMATS[round.format] ?? "Bo3",
                scramble_set_count: round.scrambleSetCount,
                groups_number: Math.max(1, round.scrambleSetCount),
                is_dual: false,
                time_limit: round.timeLimit ?? null,
                cumulative_time_limit: null,
                cutoff: null,
            };
        });

        return { id: eventCode, name: event.id, rounds };
    });

    return {
        competition: toProviderCompetition(wcif),
        events,
        persons: [],
        official: true,
    };
}

export const getMeHandler = (override?: Partial<ProviderMeResponse>) =>
    http.get("*/api/tnoodle/me", () =>
        HttpResponse.json(createMeResponse(override)),
    );

export const getScrambleProgramHandler = (
    override?: Partial<ProviderScrambleProgram>,
) =>
    http.get("*/api/tnoodle/scramble-program", () =>
        HttpResponse.json(createScrambleProgramInfo(override)),
    );

export const getCompetitionsHandler = () =>
    http.get("*/api/tnoodle/competitions", () =>
        HttpResponse.json({
            competitions: [
                toProviderCompetition(
                    createWcif({
                        id: "Worlds2026",
                        name: "World Championship 2026",
                    }),
                ),
                toProviderCompetition(
                    createWcif({
                        id: "ExamplistanNationals2026",
                        name: "Examplistan Nationals 2026",
                    }),
                ),
            ],
        }),
    );

export const getCompetitionRoundsHandler = (wcif?: Wcif) =>
    http.get("*/api/tnoodle/competitions/:competitionId/rounds", () =>
        HttpResponse.json(toProviderRoundsResponse(wcif ?? createWcif())),
    );

export const handlers = [
    getMeHandler(),
    getScrambleProgramHandler(),
    getCompetitionsHandler(),
    getCompetitionRoundsHandler(),
];
