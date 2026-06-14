import * as React from "react";

import { PlatformSelector } from "./PlatformSelector";
import { GenericShareScreen, PLATFORMS } from "./GenericShareScreen";

export type SharePlatformScreenProps = {
    visible: boolean;
    onClose: () => void;
    currentUrl: string;
};

export const SharePlatformScreenWrapper: React.FC<SharePlatformScreenProps> = ({
    visible,
    onClose,
    currentUrl,
}) => {
    const [selectedPlatform, setSelectedPlatform] = React.useState<typeof PLATFORMS[number] | null>(null);

    const handleSelectPlatform = React.useCallback((platform: typeof PLATFORMS[number]) => {
        setSelectedPlatform(platform);
    }, []);

    const handleCloseAll = React.useCallback(() => {
        setSelectedPlatform(null);
        onClose();
    }, [onClose]);

    const handleCloseGeneric = React.useCallback(() => {
        setSelectedPlatform(null);
    }, []);

    return (
        <>
            {/* Platform Selector - Main modal */}
            <PlatformSelector
                visible={visible && !selectedPlatform}
                onClose={handleCloseAll}
                onSelectPlatform={handleSelectPlatform}
            />

            {/* Generic Share Screen for all platforms */}
            <GenericShareScreen
                visible={!!selectedPlatform}
                platform={selectedPlatform}
                currentUrl={currentUrl}
                onClose={handleCloseGeneric}
            />
        </>
    );
};

export { SharePlatformScreenWrapper as SharePlatformScreen };

export default SharePlatformScreenWrapper;
