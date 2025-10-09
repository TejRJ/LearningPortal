import mongoose from 'mongoose';

const LessonSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    content: { type: String, required: true },
    order: { type: Number, required: true, min: 0, index: true },
    courseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    videoUrl: { type: String }
  },
  { timestamps: true }
);

LessonSchema.index({ courseId: 1, order: 1 }, { unique: true });

export default mongoose.models.Lesson || mongoose.model('Lesson', LessonSchema);


