import { useTheme } from '../contexts/ThemeContext'

const popularColors = [
  { name: '活力红', color: '#EF4444' },
  { name: '橙色', color: '#F59E0B' },
  { name: '柠檬黄', color: '#EAB308' },
  { name: '草绿', color: '#22C55E' },
  { name: '天空蓝', color: '#3B82F6' },
  { name: '靛蓝', color: '#6366F1' },
  { name: '紫色', color: '#A855F7' },
  { name: '粉红', color: '#EC4899' },
]

export function EnhancedColorPicker() {
  const { customColor, setCustomColor, setTheme } = useTheme()

  const handleColorChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newColor = e.target.value
    setCustomColor(newColor)
    setTheme('custom')
  }

  const handlePresetClick = (color: string) => {
    setCustomColor(color)
    setTheme('custom')
  }

  return (
    <div className="space-y-6">
      <div>
        <label className="block text-sm font-medium mb-3" style={{ color: 'var(--color-text-secondary)' }}>
          自定义主色
        </label>
        
        <div className="flex flex-col sm:flex-row gap-6">
          <div className="relative">
            <div className="w-20 h-20 rounded-lg shadow-lg overflow-hidden border-4 cursor-pointer transition-transform hover:scale-105" style={{ borderColor: 'var(--color-border)' }}>
              <div 
                className="w-full h-full"
                style={{ backgroundColor: customColor }}
              />
              <input
                type="color"
                value={customColor}
                onChange={handleColorChange}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                title="点击选择颜色"
              />
            </div>
            <div className="mt-3 text-center">
              <p className="text-sm font-bold" style={{ color: 'var(--color-text)' }}>
                {customColor.toUpperCase()}
              </p>
              <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                当前主色
              </p>
            </div>
          </div>

          <div className="flex-1">
            <p className="text-xs font-medium mb-3" style={{ color: 'var(--color-text-secondary)' }}>
              快速选择
            </p>
            <div className="flex flex-wrap gap-2">
              {popularColors.map((preset) => (
                <button
                  key={preset.color}
                  onClick={() => handlePresetClick(preset.color)}
                  className="group relative w-10 h-10 rounded-lg overflow-hidden shadow-sm transition-all hover:shadow-md hover:scale-110"
                  title={preset.name}
                >
                  <div 
                    className="w-full h-full"
                    style={{ backgroundColor: preset.color }}
                  />
                  {customColor.toLowerCase() === preset.color.toLowerCase() && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-30">
                      <span className="text-white text-sm">✓</span>
                    </div>
                  )}
                  <div className="absolute -bottom-full left-0 right-0 bg-gray-900 bg-opacity-90 text-white text-xs py-1 text-center transition-all group-hover:bottom-0">
                    {preset.name}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="p-4 rounded-lg" style={{ backgroundColor: 'var(--color-bg-secondary)' }}>
        <div className="flex items-center gap-3 mb-3">
          <div 
            className="w-4 h-4 rounded"
            style={{ backgroundColor: customColor }}
          />
          <span className="text-sm font-medium" style={{ color: 'var(--color-text)' }}>
            实时预览
          </span>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <button className="px-4 py-2 rounded-lg text-sm font-medium transition-all hover:opacity-90" 
                  style={{ backgroundColor: customColor, color: 'white' }}>
            主要按钮
          </button>
          <div className="px-4 py-2 rounded-lg text-sm font-medium border-2 transition-all" 
               style={{ 
                 borderColor: customColor, 
                 color: customColor,
                 backgroundColor: 'transparent'
               }}>
            次要按钮
          </div>
        </div>
      </div>
    </div>
  )
}
