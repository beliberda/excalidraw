import { CaptureUpdateAction } from "@excalidraw/element";

import { Switch } from "../components/Switch";
import { t } from "../i18n";

import { register } from "./register";

export const actionToggleAutoShapeAlign = register<boolean>({
  name: "toggleAutoShapeAlign",
  label: "labels.autoShapeAlign",
  viewMode: false,
  trackEvent: false,
  perform(elements, appState, value) {
    return {
      appState: {
        ...appState,
        autoShapeAlignEnabled: value ?? !appState.autoShapeAlignEnabled,
      },
      captureUpdate: CaptureUpdateAction.NEVER,
    };
  },
  checked: (appState) => appState.autoShapeAlignEnabled,
  PanelComponent: ({ appState, updateData }) => (
    <fieldset>
      <legend>{t("labels.autoShapeAlign")}</legend>
      <Switch
        name="autoShapeAlign"
        title={t("labels.autoShapeAlignHint")}
        checked={appState.autoShapeAlignEnabled}
        onChange={(value) => updateData(value)}
      />
    </fieldset>
  ),
});
