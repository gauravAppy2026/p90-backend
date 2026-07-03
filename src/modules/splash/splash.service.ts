import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  SplashConfig,
  SplashConfigDocument,
} from './schemas/splash-config.schema';
import { UpdateSplashConfigDto } from './dto/splash.dto';

const DEFAULT_MODULES: SplashConfig['modules'] = {
  quickStart: {
    title: 'Quick Start Guide',
    description:
      'Learn the basics of your device and get started with your first session.',
    badge: 'FREE',
    isActive: true,
  },
  thirtyDay: {
    title: 'The 30-Day Recharge',
    description:
      'Unlock this innovative companion program, designed to support you in your health journey. You will learn simple steps to take charge of your physical, mental and emotional well-being with daily actions, food suggestions and easy tracking tools.',
    badge: 'PREMIUM',
    moreInfoUrl: 'https://livingfoodmission.org/30-day-recharge',
    isActive: true,
  },
  allIn: {
    title: 'NUMA Plus',
    description:
      'Everything in the 30-Day Recharge plus private consultation, herbal protocol, weekly Zoom, and retreat discounts.',
    badge: 'PLUS',
    moreInfoUrl: 'https://livingfoodmission.org/services',
    isActive: true,
    welcomeText:
      'Welcome to NUMA Plus. You now have access to a 2.5-hour private video consultation, a 16-week personalized food and herbal protocol, weekly Zoom group calls, and a 25% retreat discount.',
    bodyText:
      'Your next step is to schedule the private video consultation. The consultant will review your completed Self-Assessment Questionnaire and walk you through your personalized protocol. After that, you’ll be added to the weekly Zoom call schedule and given access to recorded living-foods cooking classes.',
  },
};

@Injectable()
export class SplashService implements OnModuleInit {
  constructor(
    @InjectModel(SplashConfig.name) private readonly model: Model<SplashConfigDocument>,
  ) {}

  async onModuleInit() {
    const count = await this.model.countDocuments();
    if (count === 0) {
      await this.model.create({ modules: DEFAULT_MODULES });
      return;
    }
    await this.migrateBranding();
  }

  // One-time, idempotent rebrand of a live config that was seeded before the
  // All-In → NUMA Plus rename. Only rewrites values that still contain the old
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
