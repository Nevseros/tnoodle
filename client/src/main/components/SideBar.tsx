import { useCallback, useEffect, useMemo, useState } from "react";
import { Collapse, Spinner } from "react-bootstrap";
import { useDispatch, useSelector } from "react-redux";
import { client as tnoodleClient } from "../api/tnoodle";
import logo from "../assets/tnoodle_logo.svg";
import type RootState from "../model/RootState";
import {
    addCachedObject,
    setIsManualSelection,
    setIsOfficialCompetition,
} from "../redux/slice/InformationSlice";
import {
    setBestMbldAttempt,
    setSuggestedFmcTranslations,
} from "../redux/slice/EventDataSlice";
import { setFileZip } from "../redux/slice/ScramblingSlice";
import { setCompetitionName, setWcif } from "../redux/slice/WcifSlice";
import { getDefaultCompetitionName } from "../util/competition.name.util";
import {
    deleteParameter,
    getQueryParameter,
    setQueryParameter,
} from "../util/query.param.util";
import { defaultWcif } from "../util/wcif.util";
import "./SideBar.css";
import type { Wcif } from "../api/cubingrf.schemas";
import { setShowColorPicker } from "../redux/slice/SettingsSlice";
import type { CompetitionSummary, User } from "../api/cubingrf.schemas";
import { useAuth } from "react-oidc-context";
import { loginWithMode } from "../api/cubingrf.oidc";
import {
    configure,
    getCompetitions as fetchCompetitions,
    getMe as fetchMe,
    isCompetitionOfficial,
    loadWcif,
} from "../api/cubingrf";

const SideBar = () => {
    const [loadingUser, setLoadingUser] = useState(false);
    const [loadingCompetitions, setLoadingCompetitions] = useState(false);
    const [loadingCompetitionInfo, setLoadingCompetitionInfo] = useState(false);

    const cachedObjects = useSelector(
        (state: RootState) => state.informationSlice.cachedObjects,
    );
    const wcif = useSelector((state: RootState) => state.wcifSlice.wcif);
    const backendWcifVersion = useSelector(
        (state: RootState) => state.wcifSlice.backendWcifVersion,
    );
    const generatingScrambles = useSelector(
        (state: RootState) => state.scramblingSlice.generatingScrambles,
    );
    const showColorPicker = useSelector(
        (state: RootState) => state.settingsSlice.showColorPicker,
    );

    const [me, setMe] = useState<User>();
    const [upcomingCompetitions, setUpcomingCompetitions] =
        useState<CompetitionSummary[]>();
    const [userError, setUserError] = useState<string>();
    const [competitionsError, setCompetitionsError] = useState<string>();
    const [competitionInfoError, setCompetitionInfoError] = useState<string>();
    const [reloadToken, setReloadToken] = useState(0);

    const [isOpen, setIsOpen] = useState(true);

    const handleIsOpen = useCallback(
        () => setIsOpen(window.innerWidth > 992),
        [setIsOpen],
    );

    const oidcAuth = useAuth();

    useEffect(() => {
        window.addEventListener("resize", handleIsOpen);

        return () => window.removeEventListener("resize", handleIsOpen);
    }, [handleIsOpen]);

    useEffect(() => {
        if (!oidcAuth.isAuthenticated) {
            setMe(undefined);
            setUpcomingCompetitions(undefined);
            setUserError(undefined);
            setCompetitionsError(undefined);

            return;
        }

        configure({ bearer: oidcAuth.user?.access_token });

        if (!me) {
            setLoadingUser(true);
            setUserError(undefined);

            fetchMe()
                .then((response) => setMe(response.me))
                .catch(() =>
                    setUserError("Не удалось загрузить данные пользователя."),
                )
                .finally(() => setLoadingUser(false));
        }

        if (!upcomingCompetitions) {
            setLoadingCompetitions(true);
            setCompetitionsError(undefined);

            fetchCompetitions()
                .then((response) => setUpcomingCompetitions(response))
                .catch(() =>
                    setCompetitionsError(
                        "Не удалось загрузить список соревнований.",
                    ),
                )
                .finally(() => setLoadingCompetitions(false));
        }
    }, [
        upcomingCompetitions,
        me,
        oidcAuth.isAuthenticated,
        oidcAuth.user,
        reloadToken,
    ]);

    const competitions = useMemo(() => {
        if (
            wcif.id === defaultWcif.id ||
            wcif.name === getDefaultCompetitionName()
        ) {
            return upcomingCompetitions || [];
        }

        if (upcomingCompetitions === undefined) {
            return [{ id: wcif.id, name: wcif.name }];
        }

        const queryParamId = getQueryParameter("competitionId");
        const isUpcoming = upcomingCompetitions.some(
            (comp) => comp.id === queryParamId,
        );

        if (isUpcoming) {
            return upcomingCompetitions;
        } else {
            return [...upcomingCompetitions, { id: wcif.id, name: wcif.name }];
        }
    }, [wcif, upcomingCompetitions]);

    const dispatch = useDispatch();

    const handleManualSelection = () => {
        dispatch(setIsManualSelection(true));
        dispatch(setIsOfficialCompetition(false));
        dispatch(setWcif({ ...defaultWcif }));
        dispatch(setBestMbldAttempt());
        dispatch(setCompetitionName(getDefaultCompetitionName()));
        dispatch(setFileZip());
        dispatch(setSuggestedFmcTranslations());

        deleteParameter("competitionId");
    };

    const getAndCacheBestMbldAttempt = useCallback(
        (wcif: Wcif) => {
            tnoodleClient
                .calculateMbldBest({
                    body: wcif.persons,
                })
                .then((response) => {
                    const attempted = response?.attempted;

                    if (!!attempted) {
                        dispatch(
                            addCachedObject({
                                competitionId: wcif.id,
                                identifier: "bestMbldAttempt",
                                object: attempted,
                            }),
                        );
                        dispatch(setBestMbldAttempt(attempted));
                    }
                });
        },
        [dispatch],
    );

    const getAndCacheSuggestedFmcTranslations = useCallback(
        (wcif: Wcif) => {
            tnoodleClient
                .calculateSuggestedFmcTranslations({
                    body: wcif.persons,
                })
                .then((response) => {
                    dispatch(
                        addCachedObject({
                            competitionId: wcif.id,
                            identifier: "suggestedFmcTranslations",
                            object: response,
                        }),
                    );
                    dispatch(setSuggestedFmcTranslations(response));
                });
        },
        [dispatch],
    );

    const updateWcif = useCallback(
        (wcif: Wcif, official: boolean) => {
            dispatch(setIsManualSelection(false));
            dispatch(setIsOfficialCompetition(official));
            dispatch(setWcif(wcif));
            dispatch(setFileZip());
        },
        [dispatch],
    );

    const loadCompetition = useCallback(
        (competitionId: string | null) => {
            if (competitionId === null) {
                return;
            }

            if (wcif.id === competitionId) {
                return;
            }

            // For quick switching between competitions.
            let cachedObject = cachedObjects[competitionId];

            if (
                !!cachedObject &&
                cachedObject.wcif.formatVersion === backendWcifVersion
            ) {
                updateWcif(
                    cachedObject.wcif,
                    isCompetitionOfficial(competitionId),
                );

                let cachedSuggestedFmcTranslations =
                    cachedObject.suggestedFmcTranslations;
                dispatch(
                    setSuggestedFmcTranslations(cachedSuggestedFmcTranslations),
                );

                let cachedBestMbldAttempt = cachedObject.bestMbldAttempt;
                dispatch(setBestMbldAttempt(cachedBestMbldAttempt));
            } else if (!!backendWcifVersion) {
                configure({ bearer: oidcAuth.user?.access_token });

                setLoadingCompetitionInfo(true);
                setCompetitionInfoError(undefined);

                loadWcif(competitionId)
                    .then(({ wcif, official }) => {
                        updateWcif(wcif, official);
                        dispatch(
                            addCachedObject({
                                competitionId,
                                identifier: "wcif",
                                object: wcif,
                            }),
                        );
                        getAndCacheSuggestedFmcTranslations(wcif);
                        getAndCacheBestMbldAttempt(wcif);
                    })
                    .catch(() =>
                        setCompetitionInfoError(
                            "Не удалось загрузить данные соревнования.",
                        ),
                    )
                    .finally(() => setLoadingCompetitionInfo(false));
            }
        },
        [
            dispatch,
            wcif.id,
            cachedObjects,
            backendWcifVersion,
            getAndCacheBestMbldAttempt,
            getAndCacheSuggestedFmcTranslations,
            updateWcif,
            oidcAuth.user,
        ],
    );

    useEffect(() => {
        const queryParamId = getQueryParameter("competitionId");

        if (wcif.id !== queryParamId) {
            loadCompetition(queryParamId);
        }
    }, [loadCompetition, wcif.id]);

    const handleCompetitionSelection = useCallback(
        (competitionId: string) => {
            setQueryParameter("competitionId", competitionId);
            loadCompetition(competitionId);
        },
        [loadCompetition],
    );

    const logInButton = () => {
        return (
            <div className="vstack gap-2">
                <button
                    type="button"
                    className="btn btn-primary btn-lg"
                    onClick={() =>
                        oidcAuth.isAuthenticated
                            ? oidcAuth.removeUser()
                            : loginWithMode(oidcAuth)
                    }
                    disabled={generatingScrambles}
                >
                    {oidcAuth.isAuthenticated ? "Выйти" : "Войти"}
                </button>
                {!!me && (
                    <p className="text-white">
                        Здравствуйте, {me.name}!
                        <br />
                        Доступно соревнований: {competitions.length}
                    </p>
                )}
            </div>
        );
    };

    const loadingElement = (text: string) => (
        <div className="text-white">
            <Spinner animation="border" role="status" />
            <p>{text}...</p>
        </div>
    );

    const loadingArea = () => {
        if (loadingUser) {
            return loadingElement("Загрузка пользователя");
        }

        if (loadingCompetitions) {
            return loadingElement("Загрузка списка соревнований");
        }

        if (loadingCompetitionInfo) {
            return loadingElement("Загрузка информации о соревновании");
        }
    };

    const retryButton = (onClick: () => void) => (
        <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onClick}
            disabled={generatingScrambles}
        >
            Повторить
        </button>
    );

    const errorsArea = () => (
        <>
            {!!userError && (
                <div className="text-warning" role="alert">
                    <p className="m-0">{userError}</p>
                    {retryButton(() => setReloadToken((token) => token + 1))}
                </div>
            )}
            {!!competitionsError && (
                <div className="text-warning" role="alert">
                    <p className="m-0">{competitionsError}</p>
                    {retryButton(() => setReloadToken((token) => token + 1))}
                </div>
            )}
            {!!competitionInfoError && (
                <div className="text-warning" role="alert">
                    <p className="m-0">{competitionInfoError}</p>
                    {retryButton(() =>
                        loadCompetition(getQueryParameter("competitionId")),
                    )}
                </div>
            )}
        </>
    );

    const settingsArea = () => (
        <div className="form-check form-switch text-white">
            <input
                type="checkbox"
                role="switch"
                className="form-check-input"
                id="colorPicker"
                disabled={generatingScrambles}
                checked={showColorPicker}
                onChange={(e) => dispatch(setShowColorPicker(e.target.checked))}
            />
            <label className="form-check-label" htmlFor="colorPicker">
                Показать выбор цветов граней
            </label>
        </div>
    );

    return (
        <div className="h-100 pb-2">
            <div className="d-flex flex-lg-column align-items-center overflow-hidden">
                <img
                    className="tnoodle-logo mt-2"
                    src={logo}
                    alt="Логотип TNoodle"
                />
                <h1 className="display-3" id="title">
                    TNoodle
                </h1>
                <button
                    type="button"
                    className="btn btn-primary btn-lg btn-outline-light ms-auto d-lg-none"
                    onClick={() => setIsOpen(!isOpen)}
                    disabled={generatingScrambles}
                    aria-label="Переключить меню"
                    aria-expanded={isOpen}
                >
                    <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 30 30"
                        width={30}
                        height={30}
                    >
                        <path
                            stroke="currentColor"
                            strokeWidth={2}
                            strokeLinecap="round"
                            strokeMiterlimit={10}
                            d="M4 7h22M4 15h22M4 23h22"
                        />
                    </svg>
                </button>
            </div>
            <Collapse in={isOpen} className="mt-2">
                <div className="vstack gap-2">
                    {settingsArea()}
                    {!!competitions && (
                        <div className="vstack gap-2">
                            {(competitions.length > 0 ||
                                !!competitionsError) && (
                                <button
                                    id="manual-selection-button"
                                    type="button"
                                    className="btn btn-primary btn-lg btn-outline-light"
                                    onClick={handleManualSelection}
                                    disabled={generatingScrambles}
                                >
                                    Ручной выбор
                                </button>
                            )}
                            <div className="btn-group-vertical" role="group">
                                {competitions.map((competition) => (
                                    <button
                                        key={competition.id}
                                        type="button"
                                        className="btn btn-primary btn-lg"
                                        disabled={generatingScrambles}
                                        onClick={() =>
                                            handleCompetitionSelection(
                                                competition.id,
                                            )
                                        }
                                    >
                                        {competition.name}
                                    </button>
                                ))}
                            </div>
                            {loadingArea()}
                        </div>
                    )}
                    {errorsArea()}
                    {logInButton()}
                </div>
            </Collapse>
        </div>
    );
};

export default SideBar;
