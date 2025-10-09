import mongoose from 'mongoose';

const CourseSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, index: true },
    description: { type: String, required: true },
    category: { type: String, index: true, default: null },
    difficulty: { type: String, enum: ['beginner', 'intermediate', 'advanced'], required: true, index: true },
    imageUrl: { type: String },
    lessons: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Lesson' }]
  },
  { timestamps: true }
);

// Clear the model cache to ensure schema changes take effect
delete mongoose.models.Course;

export default mongoose.model('Course', CourseSchema);


