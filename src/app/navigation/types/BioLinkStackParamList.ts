import type { BioLink } from "../../../features/biolink/types/biolink.types";

export type BioLinkStackParamList = {
    BioLinkList: undefined;
    BioLinkAnalyticsScreen: {
        item: BioLink;
        baseDomain?: string;
        initialStartDate?: string;
        initialEndDate?: string;
    };
};