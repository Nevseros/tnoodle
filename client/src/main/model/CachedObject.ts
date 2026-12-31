import type { Wcif } from "../api/cubingrf.schemas";

export default interface CachedObject {
    bestMbldAttempt: number;
    suggestedFmcTranslations: string[];
    wcif: Wcif;
}
