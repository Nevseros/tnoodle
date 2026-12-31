import { screen, waitFor, within } from "@testing-library/react";
import type { UserEvent } from "@testing-library/user-event";
import App from "../App";
import { findExtension } from "../main/util/extension.util";
import { defaultWcif, frontendStatusExtensionId } from "../main/util/wcif.util";
import { httpSpy, testMockServer, websocketSpy } from "./mock/api.mock";
import { mockCompetitions } from "./mock/wcif.mock.ts";
import { toProviderRoundsResponse } from "../main/api/cubingrf.mocks.ts";
import { mapRoundsToWcif } from "../main/api/cubingrf";
import {
    getCopies,
    getFmcLanguageTags,
    getMbldCubesCount,
    getRounds,
    scrambledEventIds,
} from "./util/wcif.test.util";
import { renderWithProviders, replaceValue } from "./util/render";
import { delay, http } from "msw";
import type { Mock } from "vitest";

const lastZipRequest = (routeSpy: Mock) => {
    const [websocketPayload] = routeSpy.mock.lastCall!;

    return {
        wcif: websocketPayload.wcif,
        password: websocketPayload.zipPassword,
    };
};

const eventTable = async (name: string) =>
    within(await screen.findByRole("table", { name }));

const escapeRegExp = (value: string) =>
    value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const generateScrambles = async (user: UserEvent) =>
    await user.click(
        screen.getByRole("button", { name: "Сгенерировать скрамблы" }),
    );

const selectCompetition = async (user: UserEvent, name: string) => {
    await user.click(screen.getByRole("button", { name }));
    await screen.findByText(
        new RegExp(
            `Найдено дисциплин: \\d+ \\(соревнование «${escapeRegExp(name)}»\\)\\.`,
        ),
    );
};

describe("manual selection", () => {
    it("generates a single round of 3x3x3 by default", async () => {
        const routeSpy = websocketSpy(testMockServer);
        const { user } = await renderWithProviders(<App />);

        await generateScrambles(user);

        const { wcif, password } = lastZipRequest(routeSpy);
        expect(scrambledEventIds(wcif)).toEqual(["333"]);
        expect(password).toBeNull();
        expect(findExtension(wcif, frontendStatusExtensionId)?.data).toEqual({
            isStaging: false,
            isManual: true,
            isSignedBuild: true,
            isAllowedVersion: true,
            isOfficialCompetition: false,
        });
    });

    it("sends round settings and the password along", async () => {
        const routeSpy = websocketSpy(testMockServer);
        const { user } = await renderWithProviders(<App />);
        const cube = await eventTable("Кубик 3x3x3");

        await user.selectOptions(cube.getByLabelText("Раунды"), "4");
        await user.selectOptions(cube.getByLabelText("Раунд 2: формат"), "Bo3");
        await replaceValue(
            user,
            cube.getByLabelText("Раунд 2: наборы скрамблов"),
            6,
        );
        await replaceValue(user, cube.getByLabelText("Раунд 2: копии"), 7);
        await user.type(screen.getByLabelText("Пароль"), "wca123");

        await generateScrambles(user);

        const { wcif, password } = lastZipRequest(routeSpy);
        expect(password).toBe("wca123");
        expect(getRounds(wcif, "333")).toEqual([
            expect.objectContaining({
                id: "333-r1",
                format: "a",
                scrambleSetCount: 1,
            }),
            expect.objectContaining({
                id: "333-r2",
                format: "3",
                scrambleSetCount: 6,
            }),
            expect.objectContaining({
                id: "333-r3",
                format: "a",
                scrambleSetCount: 1,
            }),
            expect.objectContaining({
                id: "333-r4",
                format: "a",
                scrambleSetCount: 1,
            }),
        ]);
        expect([0, 1, 2, 3].map((i) => getCopies(wcif, "333", i))).toEqual([
            1, 7, 1, 1,
        ]);
    });

    it("sends MBLD cube count and FMC translations along", async () => {
        const routeSpy = websocketSpy(testMockServer);
        const { user } = await renderWithProviders(<App />);
        const cube = await eventTable("Кубик 3x3x3");
        const fmc = await eventTable("3x3x3 на количество ходов");
        const mbld = await eventTable("Мульти-блайнд");

        await user.selectOptions(cube.getByLabelText("Раунды"), "0");
        await user.selectOptions(fmc.getByLabelText("Раунды"), "3");
        await user.selectOptions(mbld.getByLabelText("Раунды"), "3");

        await replaceValue(
            user,
            mbld.getByLabelText("Выберите количество скрамблов"),
            70,
        );

        await user.click(fmc.getByRole("button", { name: "Переводы" }));
        await user.click(fmc.getByRole("checkbox", { name: "Немецкий" }));
        await user.click(fmc.getByRole("checkbox", { name: "Испанский" }));

        await generateScrambles(user);

        const { wcif } = lastZipRequest(routeSpy);
        expect(scrambledEventIds(wcif)).toEqual(["333fm", "333mbf"]);
        expect(getRounds(wcif, "333fm")).toHaveLength(3);
        expect(getRounds(wcif, "333mbf")).toHaveLength(3);
        expect(getMbldCubesCount(wcif)).toBe(70);
        expect(getFmcLanguageTags(wcif)).toEqual(["de", "es"]);
    });

    it("downloads the generated zip named after the competition", async () => {
        const { user } = await renderWithProviders(<App />);
        const download = vi
            .spyOn(HTMLAnchorElement.prototype, "click")
            .mockImplementation(() => {});
        await replaceValue(
            user,
            screen.getByLabelText("Название соревнования"),
            "Noodle Open",
        );
        await generateScrambles(user);

        await user.click(
            await screen.findByRole("button", { name: "Скачать скрамблы" }),
        );

        await waitFor(() => expect(download).toHaveBeenCalledTimes(1));
        expect(download.mock.contexts[0]).toHaveAttribute(
            "download",
            "[НЕОФИЦИАЛЬНО] Noodle Open.zip",
        );
    });
});

describe("logged in", () => {
    const [firstCompetition, secondCompetition] = mockCompetitions;

    it("generates scrambles for the selected competition", async () => {
        const { user } = await renderWithProviders(<App />, {
            isAuthenticated: true,
        });

        for (const competition of mockCompetitions) {
            const routeSpy = websocketSpy(testMockServer);
            await selectCompetition(user, competition.name);
            await generateScrambles(user);

            const providerData = toProviderRoundsResponse(competition);
            const mappedWcif = mapRoundsToWcif(
                providerData.competition,
                providerData,
            );

            expect(lastZipRequest(routeSpy).wcif).toStrictEqual({
                ...mappedWcif,
                events: mappedWcif.events.map((event) => {
                    const fixtureEvent = competition.events.find(
                        (it) => it.id === event.id,
                    );

                    return {
                        ...event,
                        extensions:
                            fixtureEvent?.extensions.filter(
                                (ext) => ext.id !== "string",
                            ) ?? [],
                        rounds: event.rounds.map((round) => {
                            const fixtureRound = fixtureEvent?.rounds.find(
                                (it) => it.id === round.id,
                            );

                            return {
                                ...round,
                                extensions:
                                    fixtureRound?.extensions.filter(
                                        (ext) => ext.id !== "string",
                                    ) ?? round.extensions,
                            };
                        }),
                    };
                }),
                extensions: [
                    {
                        id: frontendStatusExtensionId,
                        specUrl: "",
                        data: {
                            isStaging: false,
                            isManual: false,
                            isSignedBuild: true,
                            isAllowedVersion: true,
                            isOfficialCompetition: true,
                        },
                    },
                ],
            });
        }
    });

    it("restores the default events when going back to manual selection", async () => {
        const { user, store } = await renderWithProviders(<App />, {
            isAuthenticated: true,
        });

        await selectCompetition(user, firstCompetition.name);
        await user.click(screen.getByRole("button", { name: "Ручной выбор" }));

        expect(store.getState().wcifSlice.wcif.events).toStrictEqual(
            defaultWcif.events,
        );
        expect(
            screen.queryByText(/Найдено дисциплин:/),
        ).not.toBeInTheDocument();
    });

    it("fetches each competition from cubingrf.org only once", async () => {
        const routeSpy = httpSpy(
            testMockServer,
            "*/api/tnoodle/competitions/:competitionId/rounds",
            false,
        );

        const { user } = await renderWithProviders(<App />, {
            isAuthenticated: true,
        });

        await selectCompetition(user, firstCompetition.name);
        await selectCompetition(user, secondCompetition.name);
        await selectCompetition(user, firstCompetition.name);
        await selectCompetition(user, secondCompetition.name);

        expect(routeSpy).toHaveBeenCalledTimes(2);
    });

    it("does not wait for suggested MBLD and FMC settings to generate scrambles", async () => {
        const routeSpy = websocketSpy(testMockServer);

        testMockServer.use(
            http.post(
                "/frontend/fmc/languages/competitors",
                async () => await delay("infinite"),
            ),
            http.post(
                "/frontend/mbld/best",
                async () => await delay("infinite"),
            ),
        );

        const { user } = await renderWithProviders(<App />, {
            isAuthenticated: true,
        });

        await selectCompetition(user, firstCompetition.name);
        await generateScrambles(user);

        expect(routeSpy).toHaveBeenCalledTimes(1);
    });
});
