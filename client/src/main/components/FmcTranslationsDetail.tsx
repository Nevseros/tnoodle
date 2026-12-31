import { chunk } from "lodash";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import type RootState from "../model/RootState";
import { setFileZip } from "../redux/slice/ScramblingSlice";
import { client as tnoodleClient } from "../api/tnoodle";
import type { FmcLanguage } from "../api/tnoodle.schemas";
import type { WcifEvent } from "../api/cubingrf.schemas";
import { fmcTranslationsExtensionId } from "../util/wcif.util";
import { setWcifEvent } from "../redux/slice/WcifSlice";
import { findExtension, setExtensionLazily } from "../util/extension.util";
import { localizedLanguageName } from "../util/ru.names.util";

const TRANSLATIONS_PER_LINE = 3;

interface FmcTranslationsDetailProps {
    fmcWcifEvent: WcifEvent;
}

const FmcTranslationsDetail = ({
    fmcWcifEvent,
}: FmcTranslationsDetailProps) => {
    const suggestedFmcTranslations = useSelector(
        (state: RootState) => state.eventDataSlice.suggestedFmcTranslations,
    );
    const generatingScrambles = useSelector(
        (state: RootState) => state.scramblingSlice.generatingScrambles,
    );

    const [availableTranslations, setAvailableTranslations] =
        useState<FmcLanguage[]>();

    useEffect(() => {
        if (availableTranslations === undefined) {
            tnoodleClient.getFmcSheetLanguages().then((response) => {
                setAvailableTranslations(response);
            });
        }
    }, [availableTranslations]);

    const [showTranslations, setShowTranslations] = useState(false);

    const selectedTranslations = useMemo<string[]>(() => {
        return (
            findExtension(fmcWcifEvent, fmcTranslationsExtensionId)?.data
                ?.languageTags ||
            suggestedFmcTranslations ||
            []
        );
    }, [fmcWcifEvent, suggestedFmcTranslations]);

    const dispatch = useDispatch();

    const buildFmcExtension = (selectedTranslations: string[]) => {
        return {
            id: fmcTranslationsExtensionId,
            specUrl: "",
            data: { languageTags: selectedTranslations },
        };
    };

    const updateEventSelectedTranslations = useCallback(
        (selectedTranslations: string[]) => {
            setExtensionLazily(
                fmcWcifEvent,
                fmcTranslationsExtensionId,
                () => buildFmcExtension(selectedTranslations),
                (fmcWcifEvent) => {
                    dispatch(setWcifEvent(fmcWcifEvent));
                    dispatch(setFileZip());
                },
            );
        },
        [dispatch, fmcWcifEvent],
    );

    useEffect(() => {
        const wcifExtension = findExtension(
            fmcWcifEvent,
            fmcTranslationsExtensionId,
        );

        if (
            wcifExtension === undefined &&
            suggestedFmcTranslations !== undefined
        ) {
            updateEventSelectedTranslations(suggestedFmcTranslations);
        }
    }, [
        fmcWcifEvent,
        updateEventSelectedTranslations,
        suggestedFmcTranslations,
    ]);

    const handleTranslation = (id: string, status: boolean) => {
        let newSelectedTranslations = selectedTranslations.filter(
            (it) => it !== id || status,
        );

        if (status && !newSelectedTranslations.includes(id)) {
            newSelectedTranslations.push(id);
        }

        updateEventSelectedTranslations(newSelectedTranslations);
    };

    const handleSelectAllTranslations = () => {
        if (availableTranslations === undefined) {
            selectNoneTranslation();
        } else {
            updateEventSelectedTranslations(
                availableTranslations.map((trans) => trans.code),
            );
        }
    };

    const selectNoneTranslation = () => {
        updateEventSelectedTranslations([]);
    };

    const selectSuggestedTranslations = () => {
        updateEventSelectedTranslations(suggestedFmcTranslations || []);
    };

    const translationsDetail = () => {
        if (availableTranslations === undefined) {
            return;
        }

        let translationsChunks = chunk(
            availableTranslations,
            TRANSLATIONS_PER_LINE,
        );

        return translationsChunks.map((translationsChunk, i) => (
            <tr key={i}>
                {translationsChunk.map((translation, j) => {
                    let checkboxId = `fmc-${translation.code}`;
                    let translationStatus = selectedTranslations.includes(
                        translation.code,
                    );

                    return (
                        <React.Fragment key={j}>
                            <th>
                                <label
                                    className="form-label"
                                    htmlFor={checkboxId}
                                >
                                    {localizedLanguageName(
                                        translation.code,
                                        translation.name,
                                    )}
                                </label>
                            </th>
                            <th>
                                <input
                                    disabled={generatingScrambles}
                                    type="checkbox"
                                    id={checkboxId}
                                    checked={translationStatus}
                                    onChange={(e) =>
                                        handleTranslation(
                                            translation.code,
                                            e.target.checked,
                                        )
                                    }
                                />
                            </th>
                            {j < TRANSLATIONS_PER_LINE - 1 && <th />}
                        </React.Fragment>
                    );
                })}
            </tr>
        ));
    };

    return (
        <tfoot>
            <tr>
                <th colSpan={4} className="text-center">
                    <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => setShowTranslations(!showTranslations)}
                    >
                        Переводы
                    </button>
                </th>
            </tr>
            {showTranslations && (
                <>
                    <tr>
                        <th colSpan={4}>
                            <div className="btn-group">
                                <button
                                    type="button"
                                    className="btn btn-primary"
                                    onClick={handleSelectAllTranslations}
                                    disabled={generatingScrambles}
                                >
                                    Выбрать все
                                </button>
                                <button
                                    type="button"
                                    className="btn btn-primary"
                                    onClick={selectNoneTranslation}
                                    disabled={generatingScrambles}
                                >
                                    Снять все
                                </button>
                                {!!suggestedFmcTranslations && (
                                    <button
                                        type="button"
                                        className="btn btn-primary"
                                        onClick={selectSuggestedTranslations}
                                        title="Выбор основан на гражданстве участников."
                                        disabled={generatingScrambles}
                                    >
                                        Выбрать рекомендуемые
                                    </button>
                                )}
                            </div>
                        </th>
                    </tr>
                    <tr>
                        <th colSpan={4} className="text-center">
                            <table className="table table-hover">
                                <tbody>{translationsDetail()}</tbody>
                            </table>
                        </th>
                    </tr>
                </>
            )}
        </tfoot>
    );
};

export default FmcTranslationsDetail;
