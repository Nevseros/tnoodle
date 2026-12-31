import {
    competitionName2Id,
    getDefaultCompetitionName,
} from "../main/util/competition.name.util";

describe("competitionName2Id", () => {
    it("transliterates Cyrillic including Ё and Й into ASCII", () => {
        expect(competitionName2Id("Ёжик и Йога — Йошкар-Ола")).toBe(
            "EzhikiYogaYoshkar-Ola",
        );
        expect(competitionName2Id("Ёлка")).toBe("Elka");
    });

    it("keeps Latin letters, digits, underscores and hyphens", () => {
        expect(competitionName2Id("Moscow Open 2026")).toBe("MoscowOpen2026");
        expect(competitionName2Id("ABC_123-x")).toBe("ABC_123-x");
    });

    it("falls back to Competition when nothing ASCII remains", () => {
        expect(competitionName2Id("— !!! —")).toBe("Competition");
        expect(competitionName2Id("")).toBe("Competition");
    });
});

describe("getDefaultCompetitionName", () => {
    it("returns a Russian default name with today's date", () => {
        const today = new Date().toISOString().split("T")[0];
        expect(getDefaultCompetitionName()).toBe(`Скрамблы на ${today}`);
    });
});
