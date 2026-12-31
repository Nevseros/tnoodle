import { act, screen, within } from "@testing-library/react";
import EventPickerTable from "../main/components/EventPickerTable";
import { setBestMbldAttempt } from "../main/redux/slice/EventDataSlice";
import { setIsManualSelection } from "../main/redux/slice/InformationSlice";
import {
    setGeneratingScrambles,
    setScramblingProgressCurrentEvent,
    setScramblingProgressTarget,
} from "../main/redux/slice/ScramblingSlice";
import { createStore } from "../main/redux/Store";
import { getCopies, getMbldCubesCount, getRounds } from "./util/wcif.test.util";
import { renderWithProviders, replaceValue } from "./util/render";

// EventPicker reads its event from the store through EventPickerTable,
// so we render the table and focus on a single event.
const renderEvents = (store = createStore()) =>
    renderWithProviders(<EventPickerTable />, { store });

const eventTable = (name: string) => screen.findByRole("table", { name });

describe("rounds", () => {
    it("adds and removes rounds with default settings", async () => {
        const { store, user } = await renderEvents();
        const cube = within(await eventTable("Кубик 3x3x3"));

        await user.selectOptions(cube.getByLabelText("Раунды"), "4");

        expect(cube.getByLabelText("Раунд 4: наборы скрамблов")).toHaveValue(1);
        expect(cube.getByLabelText("Раунд 4: копии")).toHaveValue(1);
        expect(getRounds(store.getState().wcifSlice.wcif, "333")).toHaveLength(
            4,
        );

        await user.selectOptions(cube.getByLabelText("Раунды"), "3");

        expect(
            cube.queryByLabelText("Раунд 4: наборы скрамблов"),
        ).not.toBeInTheDocument();
        expect(getRounds(store.getState().wcifSlice.wcif, "333")).toHaveLength(
            3,
        );
    });

    it("stores edits to a single round", async () => {
        const { store, user } = await renderEvents();
        const cube = within(await eventTable("Кубик 3x3x3"));

        await user.selectOptions(cube.getByLabelText("Раунды"), "2");
        await user.selectOptions(cube.getByLabelText("Раунд 2: формат"), "Bo3");
        await replaceValue(
            user,
            cube.getByLabelText("Раунд 2: наборы скрамблов"),
            3,
        );
        await replaceValue(user, cube.getByLabelText("Раунд 2: копии"), 5);

        const { wcif } = store.getState().wcifSlice;
        const [first, second] = getRounds(wcif, "333");

        expect(second).toMatchObject({ format: "3", scrambleSetCount: 3 });
        expect(getCopies(wcif, "333", 1)).toBe(5);

        expect(first).toMatchObject({ format: "a", scrambleSetCount: 1 });
        expect(getCopies(wcif, "333", 0)).toBe(1);
    });

    it("only allows changing copies for a competition selected from the WCA", async () => {
        const store = createStore();
        store.dispatch(setIsManualSelection(false));

        await renderEvents(store);
        const cube = within(await eventTable("Кубик 3x3x3"));

        expect(cube.getByLabelText("Раунды")).toBeDisabled();
        expect(cube.getByLabelText("Раунд 1: формат")).toBeDisabled();
        expect(cube.getByLabelText("Раунд 1: наборы скрамблов")).toBeDisabled();
        expect(cube.getByLabelText("Раунд 1: копии")).toBeEnabled();
    });
});

describe("progress bar", () => {
    it("tracks scramble generation for the event", async () => {
        const { store } = await renderEvents();
        const cube = within(await eventTable("Кубик 3x3x3"));

        expect(cube.queryByRole("progressbar")).not.toBeInTheDocument();

        // Progress is reported by the backend over a websocket
        act(() => {
            store.dispatch(setScramblingProgressTarget({ "333": 3 }));
            store.dispatch(setGeneratingScrambles(true));
        });
        expect(cube.getByRole("progressbar")).toBeInTheDocument();

        act(() => {
            store.dispatch(setScramblingProgressCurrentEvent("333"));
            store.dispatch(setScramblingProgressCurrentEvent("333"));
        });
        expect(cube.getByRole("progressbar")).toHaveTextContent("2 / 3");

        act(() => {
            store.dispatch(setScramblingProgressCurrentEvent("333"));
        });
        expect(cube.getByRole("progressbar")).toHaveAttribute(
            "aria-valuenow",
            "100",
        );

        act(() => {
            store.dispatch(setGeneratingScrambles(false));
        });
        expect(cube.queryByRole("progressbar")).not.toBeInTheDocument();
    });
});

describe("multi-blind", () => {
    it("stores the requested number of cubes", async () => {
        const { store, user } = await renderEvents();
        const mbld = within(await eventTable("Мульти-блайнд"));

        await user.selectOptions(mbld.getByLabelText("Раунды"), "1");
        await replaceValue(
            user,
            mbld.getByLabelText("Выберите количество скрамблов"),
            70,
        );

        expect(getMbldCubesCount(store.getState().wcifSlice.wcif)).toBe(70);
    });

    it("warns when requesting fewer cubes than a competitor already attempted", async () => {
        const store = createStore();
        store.dispatch(setBestMbldAttempt(60));

        const { user } = await renderEvents(store);
        const mbld = within(await eventTable("Мульти-блайнд"));

        await user.selectOptions(mbld.getByLabelText("Раунды"), "1");
        const cubes = mbld.getByLabelText("Выберите количество скрамблов");

        await replaceValue(user, cubes, 60);
        expect(
            mbld.queryByText(/участник уже пробовал/),
        ).not.toBeInTheDocument();

        await replaceValue(user, cubes, 50);
        expect(
            mbld.getByText(
                "Вы выбрали 50 кубиков для мульти-блайнда, но участник уже пробовал 60 на соревнованиях. Продолжайте, только если полностью уверены в этом.",
            ),
        ).toBeInTheDocument();
    });
});
