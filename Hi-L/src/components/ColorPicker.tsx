import { View, TouchableOpacity } from 'react-native';
import { Check } from 'lucide-react-native';
import { useTheme } from '@/utils/theme';

const PRESET_COLORS = [
  '#8B5CF6', // Purple
  '#EC4899', // Pink
  '#F59E0B', // Amber
  '#10B981', // Green
  '#3B82F6', // Blue
  '#EF4444', // Red
  '#14B8A6', // Teal
  '#F97316', // Orange
  '#6366F1', // Indigo
  '#84CC16', // Lime
  '#06B6D4', // Cyan
  '#A855F7', // Violet
];

interface ColorPickerProps {
  selectedColor: string;
  onSelectColor: (color: string) => void;
}

export default function ColorPicker({ selectedColor, onSelectColor }: ColorPickerProps) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
      {PRESET_COLORS.map((color) => (
        <TouchableOpacity
          key={color}
          onPress={() => onSelectColor(color)}
          style={{
            width: 48,
            height: 48,
            borderRadius: 24,
            backgroundColor: color,
            alignItems: 'center',
            justifyContent: 'center',
            borderWidth: 3,
            borderColor: selectedColor === color ? t.text : 'transparent',
          }}
        >
          {selectedColor === color && <Check size={24} color="#FFFFFF" strokeWidth={3} />}
        </TouchableOpacity>
      ))}
    </View>
  );
}
