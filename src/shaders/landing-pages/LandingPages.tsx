import {
  splitTypographyProps,
  usePageTypography,
  type PageTypographyProps,
} from "./pageTypography";
import { LandingPageFrame, type LandingPageProps } from "./LandingPageFrame";
import { KAGE_TYPOGRAPHY } from "./pageRecipes";

export { LandingPageFrame, applyBackgroundPresentation } from "./LandingPageFrame";
export type { LandingPageFrameProps, LandingPageProps } from "./LandingPageFrame";
export type { PageTypographyProps } from "./pageTypography";

export function KageLandingPage(
  props: LandingPageProps & PageTypographyProps & { sourceUrl?: string; title?: string },
) {
  const { sourceUrl = "/landing-pages/kage.html", title = "Kage — Where stillness reveals the unseen", ...rest } = props;
  const [type, frame] = splitTypographyProps(rest);
  const customization = usePageTypography(KAGE_TYPOGRAPHY, type);
  return (
    <LandingPageFrame
      {...frame}
      customization={customization}
      title={title}
      sourceUrl={sourceUrl}
    />
  );
}
