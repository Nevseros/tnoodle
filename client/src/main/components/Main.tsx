import { type FormEvent, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { ScrambleClient } from "../api/tnoodle.socket";
import { isUsingStaging } from "../api/cubingrf.oidc";
import type RootState from "../model/RootState";
import {
    resetScramblingProgressCurrent,
    setFileZip,
    setGeneratingScrambles,
    setScramblingProgressCurrentEvent,
    setScramblingProgressTarget,
} from "../redux/slice/ScramblingSlice";
import EntryInterface from "./EntryInterface";
import EventPickerTable from "./EventPickerTable";
import Interceptor from "./Interceptor";
import "./Main.css";
import VersionInfo from "./VersionInfo";
import { frontendStatusExtensionId } from "../util/wcif.util";
import { useAuth } from "react-oidc-context";
import { convertToBlob } from "../util/data.util.ts";

const Main = () => {
    const [competitionNameFileZip, setCompetitionNameFileZip] = useState("");
    const password = useSelector(
        (state: RootState) => state.scramblingSlice.password,
    );
    const wcif = useSelector((state: RootState) => state.wcifSlice.wcif);
    const isManualSelection = useSelector(
        (state: RootState) => state.informationSlice.isManualSelection,
    );
    const isOfficialCompetition = useSelector(
        (state: RootState) => state.informationSlice.isOfficialCompetition,
    );
    const generatingScrambles = useSelector(
        (state: RootState) => state.scramblingSlice.generatingScrambles,
    );
    const fileZip = useSelector(
        (state: RootState) => state.scramblingSlice.fileZip,
    );

    const interceptorRef = useRef<Interceptor>(null);

    const oidcAuth = useAuth();

    const dispatch = useDispatch();

    const onSubmit = (evt: FormEvent) => {
        evt.preventDefault();

        if (generatingScrambles) {
            return;
        }

        if (!!fileZip) {
            convertToBlob(fileZip).then((blob) => downloadZip(blob));
        } else {
            generateZip();
        }
    };

    const onScrambleHandShake = (payload: Record<string, number>) =>
        dispatch(setScramblingProgressTarget(payload));

    const onScrambleProgress = (eventId: string) =>
        dispatch(setScramblingProgressCurrentEvent(eventId));

    const generateZip = () => {
        setCompetitionNameFileZip(wcif.name);

        let scrambleClient = new ScrambleClient(
            onScrambleHandShake,
            onScrambleProgress,
        );

        const zipPassword = !password ? null : password;

        scrambleClient
            .loadScrambles({ wcif, zipPassword }, wcif.id)
            .then((plainZip) => dispatch(setFileZip(plainZip)))
            .catch((err) => interceptorRef.current?.updateMessage(err))
            .finally(() => {
                dispatch(setGeneratingScrambles(false));
                dispatch(resetScramblingProgressCurrent());
            });
        dispatch(setGeneratingScrambles(true));
    };

    const downloadZip = (blob: Blob) => {
        // We use the unofficialZip to stamp .zip in order to prevent delegates / organizers mistakes.
        // If TNoodle version is not official (as per VersionInfo), the competition is not official
        // on cubingrf.org, or staging is used, add a [НЕОФИЦИАЛЬНО] prefix.
        let frontendStatusExtension = wcif.extensions.find(
            (ext) => ext.id === frontendStatusExtensionId,
        );

        let isValidSignedBuild = frontendStatusExtension?.data.isSignedBuild;
        let isAllowedVersion = frontendStatusExtension?.data.isAllowedVersion;

        let officialZipStatus =
            isValidSignedBuild &&
            isAllowedVersion &&
            (frontendStatusExtension?.data.isOfficialCompetition ??
                isOfficialCompetition);

        let isUnofficialZip =
            !officialZipStatus || isManualSelection || isUsingStaging();

        let fileName =
            (isUnofficialZip ? "[НЕОФИЦИАЛЬНО] " : "") +
            competitionNameFileZip +
            ".zip";

        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = fileName;
        link.target = "_blank";
        link.setAttribute("type", "hidden");

        // This is needed for firefox
        document.body.appendChild(link);

        link.click();
        link.remove();
    };

    const appOnlineMode = !!import.meta.env.VITE_TNOODLE_ONLINE_MODE;

    const scrambleButton = () => {
        if (generatingScrambles) {
            return (
                <button
                    className="btn btn-primary button-transparent form-control"
                    title="Подождите завершения генерации"
                    disabled
                >
                    Генерация скрамблов...
                </button>
            );
        }
        if (!!fileZip) {
            return (
                <button type="submit" className="btn btn-success form-control">
                    Скачать скрамблы
                </button>
            );
        }

        // At least 1 events must have at least 1 round.
        let anyEventHasRounds = wcif.events.some(
            (event) => event.rounds.length > 0,
        );

        let isLoggedCompSelection =
            !isManualSelection && oidcAuth.isAuthenticated;
        let isOnlineLocked = appOnlineMode && !isLoggedCompSelection;

        let disableScrambleButton = !anyEventHasRounds || isOnlineLocked;

        // In case the user did not select any events, we make the button a little more transparent than disabled
        let btnClass =
            "btn btn-primary form-control" +
            (disableScrambleButton ? " button-transparent" : "");

        return (
            <button
                type="submit"
                className={btnClass}
                disabled={disableScrambleButton}
                title={
                    !anyEventHasRounds
                        ? "Не выбраны дисциплины."
                        : isOnlineLocked
                          ? "Необходимо войти в аккаунт и выбрать соревнование"
                          : ""
                }
            >
                Сгенерировать скрамблы
            </button>
        );
    };

    return (
        <form onSubmit={onSubmit}>
            <div className="sticky-top bg-light">
                <Interceptor ref={interceptorRef} />
                <VersionInfo />
                <div className="container-fluid pt-2">
                    <div className="row g-3 pb-3 align-items-end">
                        <EntryInterface />
                        <div className="col-sm-4">{scrambleButton()}</div>
                    </div>
                </div>
            </div>
            <EventPickerTable />
        </form>
    );
};

export default Main;
