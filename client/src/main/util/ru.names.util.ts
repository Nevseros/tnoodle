export const WCA_EVENT_NAMES_RU: Record<string, string> = {
    "333": "Кубик 3x3x3",
    "222": "Кубик 2x2x2",
    "444": "Кубик 4x4x4",
    "555": "Кубик 5x5x5",
    "666": "Кубик 6x6x6",
    "777": "Кубик 7x7x7",
    "333bf": "3x3x3 вслепую",
    "333fm": "3x3x3 на количество ходов",
    "333oh": "3x3x3 одной рукой",
    clock: "Clock",
    fto: "FTO",
    minx: "Мегаминкс",
    pyram: "Пираминкс",
    skewb: "Скьюб",
    sq1: "Square-1",
    "444bf": "4x4x4 вслепую",
    "555bf": "5x5x5 вслепую",
    "333mbf": "Мульти-блайнд",
};

export const localizedEventName = (
    id: string,
    fallback?: string | null,
): string => {
    return WCA_EVENT_NAMES_RU[id] ?? fallback ?? id;
};

export const LANGUAGE_NAMES_RU: Record<string, string> = {
    da: "Датский",
    de: "Немецкий",
    en: "Английский",
    es: "Испанский",
    et: "Эстонский",
    fi: "Финский",
    fr: "Французский",
    hr: "Хорватский",
    hu: "Венгерский",
    id: "Индонезийский",
    it: "Итальянский",
    ja: "Японский",
    jp: "Японский",
    ko: "Корейский",
    pl: "Польский",
    pt: "Португальский",
    "pt-BR": "Португальский (Бразилия)",
    ro: "Румынский",
    ru: "Русский",
    sl: "Словенский",
    vi: "Вьетнамский",
    "zh-CN": "Китайский (упрощённый)",
    "zh-TW": "Китайский (традиционный)",
};

export const localizedLanguageName = (
    code: string,
    fallbackName?: string | null,
): string => {
    const direct =
        LANGUAGE_NAMES_RU[code] ?? LANGUAGE_NAMES_RU[code.replace("_", "-")];
    if (direct) return direct;

    try {
        const dn = new Intl.DisplayNames(["ru"], { type: "language" });
        const localized = dn.of(code);
        if (localized && localized !== code) {
            return localized.charAt(0).toUpperCase() + localized.slice(1);
        }
    } catch {
        // Intl.DisplayNames unavailable: fall back below
    }

    return fallbackName || code;
};

export const FORMAT_DESCRIPTIONS_RU: Record<string, string> = {
    "Average of 5": "Среднее из 5",
    "Mean of 3": "Среднее арифметическое из 3",
    "Best of 5": "Лучшая из 5",
    "Best of 3": "Лучшая из 3",
    "Best of 2": "Лучшая из 2",
    "Best of 1": "Лучшая из 1",
};

export const localizedFormatDescription = (description: string): string => {
    return FORMAT_DESCRIPTIONS_RU[description] ?? description;
};
