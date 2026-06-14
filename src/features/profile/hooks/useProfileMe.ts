import * as React from "react";
import { useAppDispatch, useAppSelector } from "../../../store/hooks";
import { getMyProfile } from "../store/profile.slice";

export function useProfileMe() {
    const dispatch = useAppDispatch();

    const me = useAppSelector((s) => s.profile.me);
    const loadingMe = useAppSelector((s) => s.profile.loadingMe);
    const error = useAppSelector((s) => s.profile.error);
    const hydrated = useAppSelector((s) => s.profile.hydrated);

    const refreshMe = React.useCallback(async () => {
        return dispatch(getMyProfile()).unwrap();
    }, [dispatch]);

    return {
        me,
        loadingMe,
        error,
        hydrated,
        refreshMe,
    };
}