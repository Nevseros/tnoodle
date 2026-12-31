export type User = {
    name: string;
    wca_id: string;
};

export type MeResponse = {
    me: User;
};

export type ScrambleProgramVersion = {
    name: string;
    information: string;
    download: string;
};

export type ScrambleProgramInfo = {
    current: ScrambleProgramVersion;
    allowed: string[];
    publicKeyBytes: string;
    history: string[];
};

export type CompetitionSummary = {
    id: string;
    name: string;
};

export type WcifExtension = {
    id: string;
    specUrl: string;
    data: Record<string, unknown>;
};

export type WcifRound = {
    id: string;
    format: string;
    scrambleSetCount: number;
    timeLimit?: number;
    extensions: WcifExtension[];
};

export type WcifEvent = {
    id: string;
    rounds: WcifRound[];
    extensions: WcifExtension[];
};

export type WcifRegistration = {
    status: "accepted" | "pending" | "rejected" | "cancelled";
};

export type WcifPersonalBest = {
    eventId: string;
    value: number;
};

export type WcifPerson = {
    name: string;
    registration: WcifRegistration;
    countryIso2: string;
    personalBests: WcifPersonalBest[];
};

export type WcifSchedule = {
    numberOfDays: number;
    venues: unknown[];
};

export type Wcif = {
    id: string;
    formatVersion: string;
    name: string;
    shortName: string;
    events: WcifEvent[];
    persons: WcifPerson[];
    schedule: WcifSchedule;
    extensions: WcifExtension[];
};

export type ProviderUser = {
    id: string;
    name: string;
    email: string;
    wca_id: string | null;
    rsf_id: string | null;
};

export type ProviderMeResponse = {
    user: ProviderUser;
};

export type ProviderCompetition = {
    id: string;
    name: string;
    start_date: string | null;
    end_date: string | null;
    status: number;
    type: "rsf";
    rounds_count: number;
    official: boolean;
};

export type ProviderCompetitionsResponse = {
    competitions: ProviderCompetition[];
};

export type ProviderRound = {
    id: string;
    event_code: string;
    round_number: number;
    format: string;
    scramble_set_count: number;
    groups_number: number;
    is_dual: boolean;
    time_limit: number | null;
    cumulative_time_limit: number | null;
    cutoff: number | null;
};

export type ProviderEvent = {
    id: string;
    name: string;
    rounds: ProviderRound[];
};

export type ProviderCompetitionRoundsResponse = {
    competition: ProviderCompetition;
    events: ProviderEvent[];
    persons: WcifPerson[];
    official: boolean;
};

export type ProviderScrambleProgram = {
    current: ScrambleProgramVersion;
    allowed: string[];
    public_key_bytes: string;
    history: string[];
};
