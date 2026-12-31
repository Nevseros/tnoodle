import { screen } from "@testing-library/react";
import EntryInterface from "../main/components/EntryInterface";
import { setIsManualSelection } from "../main/redux/slice/InformationSlice";
import { createStore } from "../main/redux/Store";
import { renderWithProviders, replaceValue } from "./util/render";

describe("competition name", () => {
    it("defaults to today's date", async () => {
        await renderWithProviders(<EntryInterface />);

        const today = new Date().toISOString().split("T")[0];
        expect(screen.getByLabelText("Название соревнования")).toHaveValue(
            `Скрамблы на ${today}`,
        );
    });

    it("renames the competition when edited", async () => {
        const { store, user } = await renderWithProviders(<EntryInterface />);

        await replaceValue(
            user,
            screen.getByLabelText("Название соревнования"),
            "Competition Name 2020",
        );

        const { wcif } = store.getState().wcifSlice;
        expect(wcif.name).toBe("Competition Name 2020");
        expect(wcif.shortName).toBe("Competition Name 2020");
    });

    it("cannot be edited for a competition selected from the WCA", async () => {
        const store = createStore();
        store.dispatch(setIsManualSelection(false));

        await renderWithProviders(<EntryInterface />, { store });

        expect(screen.getByLabelText("Название соревнования")).toBeDisabled();
    });
});

describe("password", () => {
    it("is hidden until the visibility toggle is clicked", async () => {
        const { user } = await renderWithProviders(<EntryInterface />);
        const password = screen.getByLabelText("Пароль");

        expect(password).toHaveAttribute("type", "password");

        await user.click(
            screen.getByRole("button", { name: "Показать пароль" }),
        );
        expect(password).not.toHaveAttribute("type", "password");

        await user.click(screen.getByRole("button", { name: "Скрыть пароль" }));
        expect(password).toHaveAttribute("type", "password");
    });

    it("is stored as it is typed", async () => {
        const { store, user } = await renderWithProviders(<EntryInterface />);

        expect(store.getState().scramblingSlice.password).toBe("");

        await user.type(screen.getByLabelText("Пароль"), "123456");

        expect(store.getState().scramblingSlice.password).toBe("123456");
    });
});
