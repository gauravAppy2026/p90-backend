import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  NutritionContent,
  NutritionContentDocument,
  NutritionSection,
} from './schemas/nutrition-content.schema';
import { UpdateNutritionContentDto } from './dto/nutrition.dto';

// Curated, license-clear Unsplash images per section (verified 200/jpeg).
const img = (id: string) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1200&q=70`;

const SECTION_IMAGES: Record<NutritionSection['key'], string> = {
  livingFoods: img('1592924802543-809bfeee53fb'),
  hydration: img('1507281549113-040fcfef650e'),
  simpleGuidance: img('1516705248460-57e157b6e703'),
};

// Seeded on first boot. Admin can edit titles, descriptions, images,
// activate/deactivate, and reorder — but the three section keys are
// fixed because the mobile screen renders them in dedicated slots.
const DEFAULT_SECTIONS: NutritionSection[] = [
  {
    key: 'livingFoods',
    title: 'Living Foods',
    description: 'Nourish your body with real food.',
    imageUrl: SECTION_IMAGES.livingFoods,
    isActive: true,
    order: 1,
  },
  {
    key: 'hydration',
    title: 'Hydration',
    description: 'Water is your foundation.',
    imageUrl: SECTION_IMAGES.hydration,
    isActive: true,
    order: 2,
  },
  {
    key: 'simpleGuidance',
    title: 'Simple Guidance',
    description: 'Keep it clean. Keep it simple.',
    imageUrl: SECTION_IMAGES.simpleGuidance,
    isActive: true,
    order: 3,
  },
];

@Injectable()
export class NutritionService implements OnModuleInit {
  constructor(
    @InjectModel(NutritionContent.name)
    private readonly model: Model<NutritionContentDocument>,
  ) {}

  async onModuleInit() {
    const count = await this.model.countDocuments();
    if (count === 0) {
      await this.model.create({ sections: DEFAULT_SECTIONS });
      return;
    }
    await this.backfillImages();
  }

  // Backfill section images on the live doc, matched by key, only where unset —
  // admin-set images are preserved. Idempotent + non-fatal.
  private async backfillImages() {
    try {
      const doc = await this.model.findOne();
      if (!doc || !Array.isArray(doc.sections)) return;
      let changed = false;
      const updated = doc.sections.map((s) => {
        const url = SECTION_IMAGES[s.key];
        if (url && !s.imageUrl) {
          changed = true;
          return { ...s, imageUrl: url };
        }
        return s;
      });
      if (changed) {
        doc.sections = updated as any;
        doc.markModified('sections');
        await doc.save();
      }
    } catch {
      // Best-effort; never block startup.
    }
  }

  async getContent(): Promise<NutritionContentDocument> {
    let doc = await this.model.findOne();
    if (!doc) doc = await this.model.create({ sections: DEFAULT_SECTIONS });
    return doc;
  }

  async updateContent(dto: UpdateNutritionContentDto): Promise<NutritionContentDocument> {
    const existing = await this.getContent();
    if (dto.headerTitle !== undefined) existing.headerTitle = dto.headerTitle;
    if (dto.headerSubtitle !== undefined) existing.headerSubtitle = dto.headerSubtitle;
    if (dto.sections) existing.sections = dto.sections as any;
    return existing.save();
  }
}
