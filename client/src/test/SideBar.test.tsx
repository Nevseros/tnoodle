import { screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it } from "vitest";
import SideBar from "../main/components/SideBar";
import { mockCompetitions } from "./mock/wcif.mock.ts";
import { renderWithProviders } from "./util/render";
import { httpSpy, testMockServer } from "./mock/api.mock.ts";
import { toProviderCompetition } from "../main/api/cubingrf.mocks.ts";
import { createStore } from "../main/redux/Store";
import { setBackendWcifVersion } from "../main/redux/slice/WcifSlice";
import { deleteParameter } from "../main/util/query.param.util";

afterEach(() => {
    deleteParameter("competitionId");
});

describe("when logged in", () => {
    it("welcomes the user and offers their upcoming competitions", async () => {
        await renderWithProviders(<SideBar />, { isAuthenticated: true });

        expect(
            screen.getByText("Здравствуйте, John Doe!", { exact: false }),
        ).toBeInTheDocument();

        expect(screen.getByText(/Доступно соревнований:/)).toBeInTheDocument();

        expect(
            screen.getByRole("button", { name: "Ручной выбор" }),
        ).toBeInTheDocument();

        const competitionButtons = within(
            screen.getByRole("group"),
        ).getAllByRole("button");

        expect(competitionButtons.map((button) => button.textContent)).toEqual(
            mockCompetitions.map((competition) => competition.name),
        );

        expect(
            screen.getByRole("button", { name: "Выйти" }),
        ).toBeInTheDocument();
    });
});

describe("when logged out", () => {
    it("only offers to log in", async () => {
        const routeSpy = httpSpy(testMockServer, "/api/tnoodle/competitions");

        await renderWithProviders(<SideBar />);

        expect(
            screen.getByRole("button", { name: "Войти" }),
        ).toBeInTheDocument();

        expect(
            screen.queryByRole("button", { name: "Ручной выбор" }),
        ).not.toBeInTheDocument();

        expect(routeSpy).not.toHaveBeenCalled();
    });
});

describe("when loading requests fail", () => {
    it("shows an error for competitions with a retry button and keeps manual selection available", async () => {
        let shouldFail = true;
        testMockServer.use(
            http.get("*/api/tnoodle/competitions", () => {
                if (shouldFail) {
                    return new HttpResponse(null, { status: 500 });
                }
                return HttpResponse.json({
                    competitions: mockCompetitions.map(toProviderCompetition),
                });
            }),
        );

        const { user } = await renderWithProviders(<SideBar />, {
            isAuthenticated: true,
        });

        expect(
            await screen.findByText(
                "Не удалось загрузить список соревнований.",
            ),
        ).toBeInTheDocument();
        expect(
            screen.getByRole("button", { name: "Ручной выбор" }),
        ).toBeInTheDocument();

        shouldFail = false;
        await user.click(screen.getByRole("button", { name: "Повторить" }));

        await waitFor(() => {
            expect(
                screen.queryByText("Не удалось загрузить список соревнований."),
            ).not.toBeInTheDocument();
        });
        expect(
            await screen.findByText(/Доступно соревнований:/),
        ).toBeInTheDocument();
    });

    it("shows an error when user data fails to load", async () => {
        testMockServer.use(
            http.get(
                "*/api/tnoodle/me",
                () => new HttpResponse(null, { status: 500 }),
            ),
        );

        await renderWithProviders(<SideBar />, { isAuthenticated: true });

        expect(
            await screen.findByText(
                "Не удалось загрузить данные пользователя.",
            ),
        ).toBeInTheDocument();
    });

    it("shows an error when competition wcif fails to load", async () => {
        testMockServer.use(
            http.get(
                "*/api/tnoodle/competitions/*/rounds",
                () => new HttpResponse(null, { status: 500 }),
            ),
        );

        const store = createStore();
        store.dispatch(setBackendWcifVersion("2.2"));

        const { user } = await renderWithProviders(<SideBar />, {
            store,
            isAuthenticated: true,
        });

        const firstCompButton = await screen.findByRole("button", {
            name: mockCompetitions[0].name,
        });
        await user.click(firstCompButton);

        expect(
            await screen.findByText(
                "Не удалось загрузить данные соревнования.",
            ),
        ).toBeInTheDocument();
    });
});
