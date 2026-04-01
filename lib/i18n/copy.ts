import type { AppLanguage } from "@/lib/i18n/language";

export interface AppCopy {
  layout: {
    languageLabel: string;
    english: string;
    chinese: string;
  };
  home: {
    kicker: string;
    title: string;
    description: string;
    studioTitle: string;
    studioDescription: string;
    controls: {
      density: string;
      speed: string;
      scale: string;
      palette: string;
      mask: string;
      reducedMotionHint: string;
      palettes: {
        balanced: string;
        cool: string;
        warm: string;
        mono: string;
      };
      masks: {
        subject: string;
        portrait: string;
        stack: string;
        heart: string;
        ring: string;
        bloom: string;
        comet: string;
        builtIn: string;
      };
    };
  };
}

const COPY: Record<AppLanguage, AppCopy> = {
  en: {
    layout: {
      languageLabel: "Language",
      english: "EN",
      chinese: "中文",
    },
    home: {
      kicker: "Canvas 2D / Code Drift",
      title: "Code Tokens, Shaped Into A Quiet Portrait",
      description:
        "A restrained React + Canvas 2D hero study: keywords, operators, short variables, and color blocks drift softly inside a mask with graceful fallback and reduced-motion support.",
      studioTitle: "Live tuning",
      studioDescription:
        "Change density, drift speed, palette, and mask in place. The canvas restarts with the new preset immediately, and the active setup is mirrored into the URL so you can share it.",
      controls: {
        density: "Density",
        speed: "Drift Speed",
        scale: "Shape Scale",
        palette: "Palette",
        mask: "Mask",
        reducedMotionHint: "System reduced motion is active, so movement is intentionally softened.",
        palettes: {
          balanced: "Balanced",
          cool: "Cool",
          warm: "Warm",
          mono: "Monochrome",
        },
        masks: {
          subject: "Default PNG",
          portrait: "Portrait SVG",
          stack: "Stack",
          heart: "Heart",
          ring: "O / Ring",
          bloom: "Bloom",
          comet: "Comet",
          builtIn: "Classic",
        },
      },
    },
  },
  zh: {
    layout: {
      languageLabel: "语言",
      english: "EN",
      chinese: "中文",
    },
    home: {
      kicker: "Canvas 2D / Code Drift",
      title: "由代码碎片拼成的安静轮廓",
      description:
        "这是一个克制的 React + Canvas 2D 首屏实验：关键字、操作符、短变量名和色块被裁切进轮廓里，做轻微漂移，并内置 fallback 与 reduced-motion 支持。",
      studioTitle: "实时调参",
      studioDescription:
        "可以直接调密度、漂移速度、配色和 mask。每次切换都会马上重建画面，而且当前组合会同步进 URL，方便直接分享。",
      controls: {
        density: "密度",
        speed: "速度",
        scale: "主体比例",
        palette: "配色",
        mask: "轮廓",
        reducedMotionHint: "系统开启了 reduced motion，所以当前预览会主动减弱位移动画。",
        palettes: {
          balanced: "平衡",
          cool: "冷色",
          warm: "暖色",
          mono: "单色",
        },
        masks: {
          subject: "默认 PNG",
          portrait: "人物 SVG",
          stack: "堆叠",
          heart: "心形",
          ring: "O 形",
          bloom: "花瓣",
          comet: "彗星",
          builtIn: "经典",
        },
      },
    },
  },
};

export const getAppCopy = (language: AppLanguage): AppCopy => {
  return COPY[language];
};
