import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  SplashConfig,
  SplashConfigDocument,
} from './schemas/splash-config.schema';
import { UpdateSplashConfigDto } from './dto/splash.dto';
import { DEFAULT_PROGRAM_LENGTH } from '../../common/utils/program-length';

const DEFAULT_MODULES: SplashConfig['modules'] = {
  quickStart: {
    title: 'Quick Start Guide',
    description:
      'Learn the basics of your device and get started with your first session.',
    badge: 'FREE',
    isActive: true,
  },
  thirtyDay: {
    title: 'The ONE CHAIR Program',
    description:
      'Unlock this innovative companion program, designed to support you in your health journey. You will learn simple steps to take charge of your physical, mental and emotional well-being with daily actions, food suggestions and easy tracking tools.',
    badge: 'PREMIUM',
    moreInfoUrl: 'https://livingfoodmission.org/30-day-recharge',
    isActive: true,
  },
  allIn: {
    title: 'NUMA Plus',
    description:
      'Everything in the ONE CHAIR Program plus private consultation, herbal protocol, weekly Zoom, and retreat discounts.',
    badge: 'PLUS',
    moreInfoUrl: 'https://livingfoodmission.org/services',
    isActive: true,
    welcomeText:
      'Welcome to NUMA Plus. You now have access to a 2.5-hour private video consultation, a 16-week personalized food and herbal protocol, weekly Zoom group calls, and a 25% retreat discount.',
    bodyText:
      'Your next step is to schedule the private video consultation. The consultant will review your completed Self-Assessment Questionnaire and walk you through your personalized protocol. After that, you’ll be added to the weekly Zoom call schedule and given access to recorded living-foods cooking classes.',
  },
};

// Curated, license-clear nature/botanical defaults (Unsplash CDN — stable,
// hotlinkable). Low-contrast backgrounds behind cards; admin can swap any of
// these from the Splash Screen page. All URLs verified to resolve (200/jpeg).
const bg = (id: string) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1600&q=70`;

const DEFAULT_THEME_BG = bg('1486162928267-e6274cb3106f');

const DEFAULT_SCREEN_BACKGROUNDS: Record<string, string> = {
  dashboard: bg('1553307236-8783cc0a3b9e'),
  todayLesson: bg('1421790500381-fc9b5996f343'),
  checklist: bg('1501778134951-6d783388a6d8'),
  tracker: bg('1544397189-b5a684ee08d9'),
  summary: bg('1569622296640-38737c1d82de'),
  resources: bg('1516705248460-57e157b6e703'),
  rewards: bg('1421790500381-fc9b5996f343'),
  quickStart: bg('1553307236-8783cc0a3b9e'),
  allInLanding: bg('1544397189-b5a684ee08d9'),
  programOverview: bg('1569622296640-38737c1d82de'),
  nutrition: bg('1607721098274-e54cbfab475d'),
};

@Injectable()
export class SplashService implements OnModuleInit {
  constructor(
    @InjectModel(SplashConfig.name) private readonly model: Model<SplashConfigDocument>,
  ) {}

  async onModuleInit() {
    const count = await this.model.countDocuments();
    if (count === 0) {
      await this.model.create({
        modules: DEFAULT_MODULES,
        themeBackgroundUrl: DEFAULT_THEME_BG,
        screenBackgrounds: DEFAULT_SCREEN_BACKGROUNDS,
      });
      return;
    }
    await this.migrateBranding();
    await this.backfillBackgrounds();
  }

  // Fill in nature-photo backgrounds for any slot the admin hasn't set, so the
  // app ships art-directed instead of on the sage gradient. Only touches unset
  // slots — admin/Lara overrides always win. Idempotent + non-fatal.
  private async backfillBackgrounds() {
    try {
      const doc = await this.model.findOne();
      if (!doc) return;
      let changed = false;

      if (!doc.themeBackgroundUrl) {
        doc.themeBackgroundUrl = DEFAULT_THEME_BG;
        changed = true;
      }

      const sb: Record<string, string> = { ...(doc.screenBackgrounds || {}) };
      for (const [key, url] of Object.entries(DEFAULT_SCREEN_BACKGROUNDS)) {
        if (!sb[key]) {
          sb[key] = url;
          changed = true;
        }
      }
      if (changed) {
        doc.screenBackgrounds = sb as SplashConfig['screenBackgrounds'];
        doc.markModified('screenBackgrounds');
        await doc.save();
      }
    } catch {
      // Best-effort; never block startup.
    }
  }

  // Idempotent rebrand of a live config seeded before the All-In → NUMA Plus
  // rename and the NUMA → ONE CHAIR rename (30-Day Recharge → ONE CHAIR
  // Program). Only rewrites values that still contain the old
  // brand, so admin customizations are preserved. Non-fatal — never blocks boot.
  private async migrateBranding() {
    try {
      const doc = await this.model.findOne();
      if (!doc) return;
      let changed = false;

      const allIn: any = doc.modules?.allIn;
      if (allIn) {
        for (const field of ['title', 'welcomeText', 'bodyText'] as const) {
          const v = allIn[field];
          if (typeof v === 'string' && /All[- ]In/.test(v)) {
            allIn[field] = v.replace(/All[- ]In/g, 'NUMA Plus');
            changed = true;
          }
        }
        if (allIn.badge === 'ALL-IN') {
          allIn.badge = 'PLUS';
          changed = true;
        }
      }

      // NUMA → ONE CHAIR (Dec 2026). Only values still on the old seeded
      // brand are rewritten; anything the admin typed is kept.
      // Live config had appName "The 30-Day Recharge" (an earlier admin
      // value), so match the old brand and the old program name.
      if (doc.appName === 'NUMA' || /30-Day Recharge/.test(doc.appName ?? '')) {
        doc.appName = 'ONE CHAIR';
        changed = true;
      }
      for (const key of ['thirtyDay', 'allIn'] as const) {
        const mod: any = doc.modules?.[key];
        if (!mod) continue;
        for (const field of ['title', 'description', 'welcomeText', 'bodyText'] as const) {
          const v = mod[field];
          if (typeof v === 'string' && /30-Day Recharge/.test(v)) {
            mod[field] = v.replace(/30-Day Recharge/g, 'ONE CHAIR Program');
            changed = true;
          }
        }
      }

      // Lara asked for a blank tagline; clear the old seeded value only.
      if (typeof doc.tagline === 'string' && /Hosted by|Living Food Mission/i.test(doc.tagline)) {
        doc.tagline = '';
        changed = true;
      }

      if (changed) {
        doc.markModified('modules');
        await doc.save();
      }
    } catch {
      // Migration is best-effort; a failure must not crash startup.
    }
  }

  async getProgramLength(): Promise<number> {
    const doc = await this.model.findOne().select('programLength').lean();
    return doc?.programLength || DEFAULT_PROGRAM_LENGTH;
  }

  async getConfig(): Promise<SplashConfigDocument> {
    let doc = await this.model.findOne();
    if (!doc) {
      doc = await this.model.create({ modules: DEFAULT_MODULES });
    }
    return doc;
  }

  async updateConfig(dto: UpdateSplashConfigDto): Promise<SplashConfigDocument> {
    const existing = await this.model.findOne();
    if (!existing) {
      return this.model.create({ ...dto, modules: dto.modules ?? DEFAULT_MODULES });
    }
    if (dto.appName !== undefined) existing.appName = dto.appName;
    if (dto.tagline !== undefined) existing.tagline = dto.tagline;
    if (dto.programLength !== undefined) existing.programLength = dto.programLength;
    if (dto.missionStatement !== undefined) existing.missionStatement = dto.missionStatement;
    if (dto.heroImageUrl !== undefined) existing.heroImageUrl = dto.heroImageUrl;
    if (dto.themeBackgroundUrl !== undefined) existing.themeBackgroundUrl = dto.themeBackgroundUrl;
    if (dto.screenBackgrounds) {
      // Merge — admin sends a partial map; keep existing keys not in
      // the payload so they can update one screen at a time.
      existing.screenBackgrounds = { ...(existing.screenBackgrounds || {}), ...dto.screenBackgrounds };
    }
    if (dto.modules) {
      existing.modules = { ...existing.modules, ...dto.modules };
    }
    return existing.save();
  }
}
