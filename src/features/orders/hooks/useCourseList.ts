import React from "react";
import { useAppDispatch, useAppSelector } from "../../../store/hooks";
import { getPublicCourses } from "../../home/store/courses.slice";

export function useCourseList() {
    const dispatch = useAppDispatch();

    const { data, loading } = useAppSelector((s) => s.courses);

    const courses = data?.list ?? [];

    const fetch = React.useCallback(() => {
        dispatch(
            getPublicCourses({
                page: 1,
                pageSize: 20,
                orderBy: "created_time",
                orderDir: "desc",
                courseCategoryIdList: [],
                filterCriterias: [],
            })
        );
    }, [dispatch]);

    React.useEffect(() => {
        fetch();
    }, [fetch]);

    return {
        courses,
        loading,
        refresh: fetch,
    };
}