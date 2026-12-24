import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import { DEFAULT_PROGRAM_LENGTH, MAX_PROGRAM_LENGTH } from '../../../common/utils/program-length';

export type SplashConfigDocument = SplashConfig & Document;

// One singleton config doc per environment. The singleton is enforced
// by the service (always upserting / reading the first record).
@Schema({ timestamps: true })
export class SplashConfig {
  @Prop({ default: 'ONE CHAIR', maxlength: 120 })
  appName: string;

  @Prop({ default: '', maxlength: 200 })
  tagline: string;

  // Number of lessons in the paid program (was a hard-coded 30). Drives
  // completion %, the "Day N of X" ring, the lesson grid and restart rules.
  @Prop({ default: DEFAULT_PROGRAM_LENGTH, min: 1, max: MAX_PROGRAM_LENGTH })
  programLength: number;

  @Prop({ maxlength: 500, default: 'Dedicated to inspiring global change toward understanding our bodies and inspiring those around us.' })
  missionStatement: string;

  // Optional hero image (overrides the default leaf logo).
  @Prop()
  heroImageUrl?: string;

  // Default nature-photo background used by any screen that doesn't
  // have its own override (see screenBackgrounds below). Sage gradient
  // is the fallback when this is unset too.
  @Prop()
  themeBackgroundUrl?: string;

  // Per-screen background overrides — each value is an admin-uploaded
  // R2 URL. Missing keys fall back to themeBackgroundUrl. Mobile reads
  // these via ThemeContext / NatureBackground.
  @Prop({ type: Object, default: () => ({}) })
  screenBackgrounds: {
    dashboard?: string;
    todayLesson?: string;
    checklist?: string;
    tracker?: string;
    summary?: string;
    resources?: string;
    rewards?: string;
    quickStart?: string;
    allInLanding?: string;
    programOverview?: string;
    nutrition?: string;
  };

  @Prop({ type: Object, default: () => ({}) })
  modules: {
    quickStart?: ModuleConfig;
    thirtyDay?: ModuleConfig;
    allIn?: ModuleConfig;
  };
}

export interface ModuleConfig {
  title: string;
  description: string;
  badge: string;
  moreInfoUrl?: string;
  isActive: boolean;
  // NUMA Plus landing page extras (optional, only used by the NUMA Plus module).
  welcomeText?: string;
  bodyText?: string;
  calendlyUrl?: string;
}

export const SplashConfigSchema = SchemaFactory.createForClass(SplashConfig);
