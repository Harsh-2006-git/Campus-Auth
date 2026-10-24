import mongoose from 'mongoose';

const fieldSchema = new mongoose.Schema({
  id: { type: String, required: true },
  label: { type: String, required: true },
  type: { 
    type: String, 
    enum: ['text', 'number', 'date', 'select', 'file', 'email', 'tel'],
    default: 'text' 
  },
  placeholder: { type: String },
  options: [String], // For select type
  required: { type: Boolean, default: false },
  enabled: { type: Boolean, default: true },
  sectionId: { type: String, required: true }
});

const sectionSchema = new mongoose.Schema({
  id: { type: String, required: true },
  title: { type: String, required: true },
  icon: { type: String, default: 'User' }, // Lucide icon name
  order: { type: Number, default: 0 },
  enabled: { type: Boolean, default: true },
  fields: [fieldSchema]
});

const formConfigSchema = new mongoose.Schema({
  formName: { type: String, default: 'StudentOnboarding' },
  sections: [sectionSchema],
  lastUpdatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

const FormConfig = mongoose.model('FormConfig', formConfigSchema);

export default FormConfig;
