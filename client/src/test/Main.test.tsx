import { screen, within } from "@testing-library/react";
import type { UserEvent } from "@testing-library/user-event";
import Main from "../main/components/Main";
import { setSuggestedFmcTranslations } from "../main/redux/slice/EventDataSlice";
import { createStore } from "../main/redux/Store";
import { getFmcLanguageTags } from "./util/wcif.test.util";
import { renderWithProviders } from "./util/render";
import { testMockServer, websocketSpy } from "./mock/api.mock.ts";

const suggestedTranslations = ["de", "en", "pt-BR"];

const renderMain = async () => {
    const store = createStore();
    store.dispatch(setSuggestedFmcTranslations(suggestedTranslations));

    const rendered = await renderWithProviders(<Main />, { store });
    const fmcLanguageTags = () =>
        getFmcLanguageTags(store.getState().wcifSlice.wcif);

    return { ...rendered, fmcLanguageTags };
};

const openFmcTranslations = async (user: UserEvent) => {
    const fmc = within(
        await screen.findByRole("table", {
            name: "3x3x3 на количество ходов",
        }),
    );
    await user.selectOptions(fmc.getByLabelText("Раунды"), "1");
    await user.click(fmc.getByRole("button", { name: "Переводы" }));
    return fmc;
};

it("only submits the form through the Generate Scrambles button", async () => {
    const routeSpy = websocketSpy(testMockServer);

    const { user } = await renderMain();
    const fmc = await openFmcTranslations(user);

    // All of these live inside the form, so they must not submit it
    await user.click(fmc.getByRole("checkbox", { name: "Немецкий" }));
    for (const name of [
        "Показать пароль",
        "Выбрать все",
        "Снять все",
        "Выбрать рекомендуемые",
        "Переводы",
    ]) {
        await user.click(screen.getByRole("button", { name }));
    }
    expect(routeSpy).not.toHaveBeenCalled();

    await user.click(
        screen.getByRole("button", { name: "Сгенерировать скрамблы" }),
    );
    expect(routeSpy).toHaveBeenCalledTimes(1);
});

describe("FMC translations", () => {
    it("start with the suggested translations", async () => {
        const { user, fmcLanguageTags } = await renderMain();
        const fmc = await openFmcTranslations(user);

        expect(fmcLanguageTags()).toEqual(suggestedTranslations);
        expect(fmc.getByRole("checkbox", { name: "Немецкий" })).toBeChecked();
        expect(
            fmc.getByRole("checkbox", { name: "Французский" }),
        ).not.toBeChecked();
    });

    it("can be bulk selected", async () => {
        const { user, fmcLanguageTags } = await renderMain();
        const fmc = await openFmcTranslations(user);

        await user.click(fmc.getByRole("button", { name: "Снять все" }));
        expect(fmcLanguageTags()).toEqual([]);
        expect(fmc.queryAllByRole("checkbox", { checked: true })).toHaveLength(
            0,
        );

        await user.click(fmc.getByRole("button", { name: "Выбрать все" }));
        expect(fmcLanguageTags()).toEqual([
            "da",
            "de",
            "en",
            "es",
            "et",
            "fi",
            "fr",
            "hr",
            "hu",
            "id",
            "it",
            "ja",
            "ko",
            "pl",
            "pt",
            "pt-BR",
            "ro",
            "ru",
            "sl",
            "vi",
            "zh-CN",
            "zh-TW",
        ]);
        expect(fmc.queryAllByRole("checkbox", { checked: false })).toHaveLength(
            0,
        );

        await user.click(
            fmc.getByRole("button", { name: "Выбрать рекомендуемые" }),
        );
        expect(fmcLanguageTags()).toEqual(suggestedTranslations);
    });

    it("can be toggled one by one", async () => {
        const { user, fmcLanguageTags } = await renderMain();
        const fmc = await openFmcTranslations(user);
        const japanese = fmc.getByRole("checkbox", { name: "Японский" });

        await user.click(japanese);
        expect(japanese).toBeChecked();
        expect(fmcLanguageTags()).toContain("ja");

        await user.click(japanese);
        expect(japanese).not.toBeChecked();
        expect(fmcLanguageTags()).not.toContain("ja");
    });
});
