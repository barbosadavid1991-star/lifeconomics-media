import { Composition, CalculateMetadataFunction, Still } from "remotion";
import { SwapList, SwapListProps } from "./SwapList";
import { SwapCarousel, SwapCarouselProps } from "./SwapCarousel";

const fromProps: CalculateMetadataFunction<SwapListProps> = ({ props }) => ({
  durationInFrames: Math.max(30, props.totalFrames || 30),
});

const empty: SwapListProps = {
  id: "demo", title: "Demo", swaps: [], scenes: [], captions: [], amp: [], audio: "", totalFrames: 30,
};

export const RemotionRoot: React.FC = () => (
  <>
    {/* Formato "PAID → FREE swaps" (lista de trocas com Bit no canto). Props geradas por agente/video_prep.py */}
    <Composition
      id="SwapList"
      component={SwapList}
      width={1080}
      height={1920}
      fps={30}
      durationInFrames={30}
      defaultProps={empty}
      calculateMetadata={fromProps}
    />
    {/* Versão imagem (carrossel IG/Threads/FB/Pinterest) da mesma mensagem: npx remotion still SwapCarousel out.png --props=... (slide=0..N) */}
    <Still id="SwapCarousel" component={SwapCarousel} width={1080} height={1350}
      defaultProps={{ title: "Demo", swaps: [], slide: 0 } as SwapCarouselProps} />
  </>
);
