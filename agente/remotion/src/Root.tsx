import { Composition, CalculateMetadataFunction, Still } from "remotion";
import { SwapList, SwapListProps } from "./SwapList";
import { SwapCarousel, SwapCarouselProps } from "./SwapCarousel";
import { ChatLesson } from "./ChatLesson";
import { ChatCarousel } from "./ChatCarousel";
import { PriceThen } from "./PriceThen";
import { PriceCarousel } from "./PriceCarousel";
import { SubCarousel } from "./SubCarousel";
import { Checklist, ChecklistCarousel } from "./Checklist";
import { TwoFriends, TwoFriendsCarousel } from "./TwoFriends";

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
    {/* Formato "história em mensagens" (sketch com lição de dinheiro). Props de agente/video_prep.py */}
    <Composition id="ChatLesson" component={ChatLesson as any} width={1080} height={1920} fps={30}
      durationInFrames={30} defaultProps={empty as any} calculateMetadata={fromProps as any} />
    <Still id="ChatCarousel" component={ChatCarousel as any} width={1080} height={1350} defaultProps={{ slide: 0 } as any} />
    {/* Formato "preços então vs agora" (inflação, dados BLS). Props de agente/video_prep.py */}
    <Composition id="PriceThen" component={PriceThen as any} width={1080} height={1920} fps={30}
      durationInFrames={30} defaultProps={empty as any} calculateMetadata={fromProps as any} />
    {/* Versão imagem do PriceThen com blocos "bars" + "tips" (ex.: subida de preço de subscrição) */}
    <Still id="SubCarousel" component={SubCarousel as any} width={1080} height={1350} defaultProps={{ slide: 0 } as any} />
    <Still id="PriceCarousel" component={PriceCarousel as any} width={1080} height={1350} defaultProps={{ slide: 0 } as any} />
    {/* Formato "checklist com pontuação" (quantos destes N fazes?). Props de agente/video_prep.py */}
    <Composition id="Checklist" component={Checklist as any} width={1080} height={1920} fps={30}
      durationInFrames={30} defaultProps={empty as any} calculateMetadata={fromProps as any} />
    <Still id="ChecklistCarousel" component={ChecklistCarousel as any} width={1080} height={1350} defaultProps={{ slide: 0, items: [], hookBig: "", passMark: 3, outroBig: "", outroSmall: "" } as any} />
    {/* Formato "2 amigos, começos diferentes" (juros compostos, corrida de 2 linhas). Props de agente/video_prep.py */}
    <Composition id="TwoFriends" component={TwoFriends as any} width={1080} height={1920} fps={30}
      durationInFrames={30} defaultProps={empty as any} calculateMetadata={fromProps as any} />
    <Still id="TwoFriendsCarousel" component={TwoFriendsCarousel as any} width={1080} height={1350} defaultProps={{ slide: 0, friends: [], hookBig: "", hookSmall: "", outroBig: "", outroSmall: "", ageFrom: 25, ageTo: 65, rate: 0.07 } as any} />
  </>
);
