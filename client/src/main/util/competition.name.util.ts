const CYRILLIC_TO_LATIN: Record<string, string> = {
    а: "a",
    б: "b",
    в: "v",
    г: "g",
    д: "d",
    е: "e",
    ё: "e",
    ж: "zh",
    з: "z",
    и: "i",
    й: "y",
    к: "k",
    л: "l",
    м: "m",
    н: "n",
    о: "o",
    п: "p",
    р: "r",
    с: "s",
    т: "t",
    у: "u",
    ф: "f",
    х: "h",
    ц: "ts",
    ч: "ch",
    ш: "sh",
    щ: "sch",
    ъ: "",
    ы: "y",
    ь: "",
    э: "e",
    ю: "yu",
    я: "ya",
};

export const getDefaultCompetitionName = () => {
    const date = new Date();
    return "Скрамблы на " + date.toISOString().split("T")[0];
};

export const competitionName2Id = (competitionName: string) => {
    const transliterated = competitionName
        .split("")
        .map((ch) => {
            const lower = ch.toLowerCase();
            const mapped = CYRILLIC_TO_LATIN[lower];
            if (mapped === undefined) return ch;
            return ch !== lower
                ? mapped.charAt(0).toUpperCase() + mapped.slice(1)
                : mapped;
        })
        .join("");

    return transliterated.replace(/[^A-Za-z0-9_-]/g, "") || "Competition";
};
