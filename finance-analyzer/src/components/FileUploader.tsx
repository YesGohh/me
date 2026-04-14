import { useState, useRef } from 'react'

interface FileUploaderProps {
  onUpload: (file: File) => void
  accept?: string
  title: string
  description: string
  icon: string
  color: string
}

export function FileUploader({ 
  onUpload, 
  accept = '.csv,.xlsx,.xls',
  title,
  description,
  icon,
  color 
}: FileUploaderProps) {
  const [isDragging, setIsDragging] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    
    const droppedFile = e.dataTransfer.files[0]
    if (droppedFile) {
      handleFile(droppedFile)
    }
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]
    if (selectedFile) {
      handleFile(selectedFile)
    }
  }

  const handleFile = (selectedFile: File) => {
    setFile(selectedFile)
    onUpload(selectedFile)
  }

  const handleClick = () => {
    inputRef.current?.click()
  }

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onClick={handleClick}
      className="relative p-6 border-2 border-dashed rounded-xl cursor-pointer transition-all hover:border-opacity-80"
      style={{
        borderColor: isDragging ? color : 'var(--color-border)',
        backgroundColor: isDragging ? `${color}10` : 'transparent',
      }}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        onChange={handleFileSelect}
        className="hidden"
      />
      
      <div className="text-center">
        <div 
          className="w-14 h-14 rounded-xl flex items-center justify-center mx-auto mb-4"
          style={{ backgroundColor: `${color}15` }}
        >
          <span className="text-3xl">{icon}</span>
        </div>
        
        <h4 className="text-base font-medium mb-2" style={{ color: 'var(--color-text)' }}>
          {title}
        </h4>
        
        <p className="text-sm mb-3" style={{ color: 'var(--color-text-secondary)' }}>
          {description}
        </p>
        
        {file ? (
          <div className="flex items-center justify-center gap-2 text-sm" style={{ color }}>
            <span>✓</span>
            <span>{file.name}</span>
          </div>
        ) : (
          <button className="text-sm font-medium transition-colors hover:opacity-80" style={{ color }}>
            选择文件
          </button>
        )}
      </div>
    </div>
  )
}
