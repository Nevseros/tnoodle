import { useDispatch, useSelector } from "react-redux";
import { MBLD_DEFAULT, MBLD_MIN } from "../constants/wca.constants";
import type RootState from "../model/RootState";
import { setWcifEvent } from "../redux/slice/WcifSlice";
import { setFileZip } from "../redux/slice/ScramblingSlice";
import type { WcifEvent } from "../api/cubingrf.schemas";
import { buildMbldExtension, mbldCubesExtensionId } from "../util/wcif.util";
import { useCallback, useEffect, useMemo } from "react";
import {
    findExtension,
    setExtensionLazily,
    upsertExtension,
} from "../util/extension.util";

interface MbldDetailProps {
    mbldWcifEvent: WcifEvent;
}

const MbldDetail = ({ mbldWcifEvent }: MbldDetailProps) => {
    const bestMbldAttempt = useSelector(
        (state: RootState) => state.eventDataSlice.bestMbldAttempt,
    );
    const generatingScrambles = useSelector(
        (state: RootState) => state.scramblingSlice.generatingScrambles,
    );

    const mbld = useMemo(() => {
        return (
            findExtension(mbldWcifEvent, mbldCubesExtensionId)?.data
                ?.requestedScrambles ||
            bestMbldAttempt ||
            MBLD_DEFAULT
        );
    }, [mbldWcifEvent, bestMbldAttempt]);

    const dispatch = useDispatch();

    const updateEventMbld = useCallback(
        (mbld: number) => {
            setExtensionLazily(
                mbldWcifEvent,
                mbldCubesExtensionId,
                () => buildMbldExtension(mbld),
                (newWcifEvent) => {
                    newWcifEvent.rounds = newWcifEvent.rounds.map(
                        (wcifRound) => {
                            const overrideExtension = buildMbldExtension(mbld);

                            return upsertExtension(
                                wcifRound,
                                overrideExtension,
                            );
                        },
                    );

                    dispatch(setWcifEvent(newWcifEvent));
                    dispatch(setFileZip());
                },
            );
        },
        [dispatch, mbldWcifEvent],
    );

    useEffect(() => {
        const wcifExtension = findExtension(
            mbldWcifEvent,
            mbldCubesExtensionId,
        );

        if (wcifExtension === undefined && bestMbldAttempt !== undefined) {
            updateEventMbld(bestMbldAttempt);
        }
    }, [mbldWcifEvent, updateEventMbld, bestMbldAttempt]);

    return (
        <tfoot>
            <tr>
                <th colSpan={3} className="text-end">
                    <label
                        className="col-form-label"
                        htmlFor="mbld-scrambles-amount"
                    >
                        Выберите количество скрамблов
                    </label>
                </th>
                <td>
                    <input
                        id="mbld-scrambles-amount"
                        className="form-control bg-dark text-white"
                        type="number"
                        value={mbld}
                        onChange={(e) =>
                            updateEventMbld(Number(e.target.value))
                        }
                        min={MBLD_MIN}
                        required
                        disabled={generatingScrambles}
                    />
                </td>
            </tr>
            {!!mbld && !!bestMbldAttempt && mbld < bestMbldAttempt && (
                <tr className="alert alert-warning">
                    <th colSpan={4}>
                        {`Вы выбрали ${mbld} кубиков для мульти-блайнда, но участник уже пробовал ${bestMbldAttempt} на соревнованиях. Продолжайте, только если полностью уверены в этом.`}
                    </th>
                </tr>
            )}
        </tfoot>
    );
};

export default MbldDetail;
