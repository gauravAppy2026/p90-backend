import { Injectable, NotFoundException, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  ProgramPhase,
  ProgramPhaseDocument,
} from './schemas/program-phase.schema';
import {
  CreateProgramPhaseDto,
  UpdateProgramPhaseDto,
} from './dto/program-phase.dto';

// Seeded on first boot if no phases exist. Matches the client's
// Foundation / Activation / Alignment / Integration arc from her
// May 25 design boards. Admin can edit / rename / re-range freely
// afterwards.
// Curated, license-clear Unsplash thumbnails matching each phase's theme
// (grounding → awakening → balance → flourishing). Verified 200/jpeg.
const img = (id: string) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1200&q=70`;

const DEFAULT_PHASES = [
  { name: 'Foundation', subtitle: 'Build the base', dayStart: 1, dayEnd: 3, order: 1, imageUrl: img('1542601906990-b4d3fb778b09') },
  { name: 'Activation', subtitle: 'Increase your flow', dayStart: 4, dayEnd: 7, order: 2, imageUrl: img('1563760836797-bf5d5f9d2243') },
  { name: 'Alignment', subtitle: 'Refine and stabilize', dayStart: 8, dayEnd: 11, order: 3, imageUrl: img('1514107729039-6ceb58b603ac') },
  { name: 'Integration', subtitle: 'Live your life in charge', dayStart: 12, dayEnd: 14, order: 4, imageUrl: img('1463554050456-f2ed7d3fec09') },
];

// The ranges the phases were seeded with for the original 30-day program.
// A phase still on exactly these ranges was never re-ranged by the admin,
// so it is safe to move it onto the 14-lesson defaults above.
const LEGACY_30_DAY_RANGES: Record<string, [number, number]> = {
  Foundation: [1, 10],
  Activation: [11, 20],
  Alignment: [21, 25],
  Integration: [26, 30],
};

@Injectable()
export class ProgramPhasesService implements OnModuleInit {
  constructor(
    @InjectModel(ProgramPhase.name)
    private readonly model: Model<ProgramPhaseDocument>,
  ) {}

  async onModuleInit() {
    const count = await this.model.countDocuments();
    if (count === 0) {
      await this.model.insertMany(DEFAULT_PHASES.map((p) => ({ ...p, isActive: true })));
      return;
    }
    await this.migrateTo14Lessons();
    await this.backfillImages();
  }

  // One-time, idempotent: re-range phases still on the old 30-day seed
  // ranges onto the 14-lesson defaults. Admin-edited ranges are left alone.
  private async migrateTo14Lessons() {
    try {
      for (const def of DEFAULT_PHASES) {
        const legacy = LEGACY_30_DAY_RANGES[def.name];
        if (!legacy) continue;
        await this.model.updateOne(
          { name: def.name, dayStart: legacy[0], dayEnd: legacy[1] },
          { $set: { dayStart: def.dayStart, dayEnd: def.dayEnd } },
        );
      }
    } catch {
      // Best-effort; never block startup.
    }
  }

  // Backfill phase thumbnails on existing docs, matched by name, only where
  // unset — so an admin-set image is never overwritten. Idempotent + non-fatal.
  private async backfillImages() {
    try {
      for (const def of DEFAULT_PHASES) {
        await this.model.updateOne(
          {
            name: def.name,
            $or: [{ imageUrl: { $exists: false } }, { imageUrl: '' }, { imageUrl: null }],
          },
          { $set: { imageUrl: def.imageUrl } },
        );
      }
    } catch {
      // Best-effort; never block startup.
    }
  }

  // Public — only active phases.
  async listActive(): Promise<ProgramPhaseDocument[]> {
    return this.model.find({ isActive: true }).sort({ order: 1, dayStart: 1 });
  }

  // Admin — all phases.
  async listAll(): Promise<ProgramPhaseDocument[]> {
    return this.model.find().sort({ order: 1, dayStart: 1 });
  }

  async create(data: CreateProgramPhaseDto): Promise<ProgramPhaseDocument> {
    return this.model.create({ ...data, isActive: data.isActive ?? true });
  }

  async update(id: string, data: UpdateProgramPhaseDto): Promise<ProgramPhaseDocument> {
    const updated = await this.model.findByIdAndUpdate(id, data, { new: true });
    if (!updated) throw new NotFoundException('Phase not found');
    return updated;
  }

  async delete(id: string): Promise<void> {
    const deleted = await this.model.findByIdAndDelete(id);
    if (!deleted) throw new NotFoundException('Phase not found');
  }
}
