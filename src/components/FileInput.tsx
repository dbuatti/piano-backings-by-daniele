"use client";

import React, { useRef, useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { LucideIcon, UploadCloud, FileText, FileAudio, XCircle, Files } from 'lucide-react';

// The file picker enforces `accept`, but dropped files bypass it.
const matchesAccept = (file: File, accept?: string) => {
  if (!accept) return true;
  return accept.split(',').map(rule => rule.trim().toLowerCase()).filter(Boolean).some(rule => {
    if (rule.startsWith('.')) return file.name.toLowerCase().endsWith(rule);
    // Some systems report no type at all (e.g. for .m4a); don't reject those.
    if (!file.type) return true;
    if (rule.endsWith('/*')) return file.type.toLowerCase().startsWith(rule.slice(0, -1));
    return file.type.toLowerCase() === rule;
  });
};

interface FileInputProps {
  id: string;
  label: string;
  icon: LucideIcon;
  accept?: string;
  onChange: (files: File[] | null) => void;
  value?: File[];
  required?: boolean;
  className?: string;
  note?: string;
  error?: string;
  disabled?: boolean;
  name?: string;
  autocomplete?: string;
  multiple?: boolean;
  maxSizeMB?: number;
}

const FileInput: React.FC<FileInputProps> = ({
  id,
  label,
  icon: Icon,
  accept,
  onChange,
  value,
  required = false,
  className,
  note,
  error,
  disabled = false,
  name,
  autocomplete = "off",
  multiple = false,
  maxSizeMB = 25,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [internalFiles, setInternalFiles] = useState<File[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);

  // Use prop value if provided, otherwise use internal state
  const files = value !== undefined ? value : internalFiles;

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement> | FileList) => {
    if (disabled) return;
    
    let selectedFiles: File[] = [];
    if (event instanceof FileList) {
      selectedFiles = Array.from(event);
    } else if (event.target.files) {
      selectedFiles = Array.from(event.target.files);
    }

    const maxBytes = maxSizeMB * 1024 * 1024;
    const wrongType = selectedFiles.filter(f => !matchesAccept(f, accept));
    const oversized = selectedFiles.filter(f => !wrongType.includes(f) && f.size > maxBytes);
    const validFiles = selectedFiles.filter(f => !wrongType.includes(f) && f.size <= maxBytes);
    const problems: string[] = [];
    if (wrongType.length > 0) {
      problems.push(`File type not supported (use ${accept}): ${wrongType.map(f => f.name).join(', ')}`);
    }
    if (oversized.length > 0) {
      problems.push(`File too large (max ${maxSizeMB}MB): ${oversized.map(f => f.name).join(', ')}`);
    }
    setFileError(problems.length > 0 ? problems.join('. ') : null);
    if (validFiles.length === 0 && selectedFiles.length > 0) {
      // nothing to add
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    if (multiple) {
      const newFiles = [...files, ...validFiles];
      if (value === undefined) setInternalFiles(newFiles);
      onChange(newFiles);
    } else {
      const newFile = validFiles[0] ? [validFiles[0]] : [];
      if (value === undefined) setInternalFiles(newFile);
      onChange(newFile.length > 0 ? newFile : null);
    }
    
    // Reset input so same file can be selected again if removed
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleButtonClick = () => {
    if (disabled) return;
    fileInputRef.current?.click();
  };

  const handleRemoveFile = (index: number, event: React.MouseEvent) => {
    event.stopPropagation();
    if (disabled) return;
    
    const newFiles = files.filter((_, i) => i !== index);
    if (value === undefined) setInternalFiles(newFiles);
    onChange(newFiles.length > 0 ? newFiles : null);
  };

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    if (disabled) return;
    event.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (event: React.DragEvent<HTMLDivElement>) => {
    if (disabled) return;
    event.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    if (disabled) return;
    event.preventDefault();
    setIsDragging(false);
    const droppedFiles = event.dataTransfer.files;
    if (droppedFiles && droppedFiles.length > 0) {
      handleFileChange(droppedFiles);
    }
  };

  const getFileIcon = (fileType: string) => {
    if (fileType.startsWith('audio/')) return FileAudio;
    if (fileType.includes('pdf')) return FileText;
    return Icon;
  };

  return (
    <div className={cn("space-y-1", className)}>
      <label htmlFor={id} className="flex items-center text-sm mb-1 font-medium text-primary">
        <Icon className="mr-1" size={14} />
        {label} {required && <span className="text-red-500 font-bold ml-1">*</span>}
      </label>
      <div
        className={cn(
          "relative flex flex-col items-center justify-center p-6 border-2 border-dashed rounded-xl text-sm transition-all duration-200",
          isDragging ? "border-accent bg-accent/5" : "border-gray-200 hover:border-secondary bg-white",
          files.length > 0 ? "border-green-200 bg-green-50/30" : "",
          error && "border-red-300 bg-red-50",
          disabled && "bg-gray-50 cursor-not-allowed opacity-70"
        )}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <input
          id={id}
          name={name || id}
          type="file"
          accept={accept}
          onChange={handleFileChange}
          ref={fileInputRef}
          className="hidden"
          disabled={disabled}
          multiple={multiple}
          autoComplete={autocomplete}
        />
        
        {files.length === 0 ? (
          <>
            <UploadCloud className={cn("h-10 w-10 mb-3", isDragging ? "text-accent" : "text-gray-300")} />
            <p className="text-gray-600 mb-3 text-center font-medium">
              Drag & drop {multiple ? 'files' : 'a file'} here or
            </p>
            <Button
              type="button"
              onClick={handleButtonClick}
              variant="outline"
              className="bg-white border-gray-200 text-primary hover:bg-gray-50 font-bold rounded-lg"
              disabled={disabled}
            >
              Browse Files
            </Button>
          </>
        ) : (
          <div className="w-full space-y-2">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-green-700 uppercase tracking-wider flex items-center">
                <Files className="mr-1 h-3 w-3" /> {files.length} File{files.length > 1 ? 's' : ''} Attached
              </span>
              <Button 
                type="button" 
                variant="ghost" 
                size="sm" 
                onClick={handleButtonClick}
                className="h-7 text-[10px] font-bold uppercase text-primary"
              >
                {multiple ? 'Add More' : 'Replace'}
              </Button>
            </div>
            <div className="max-h-40 overflow-y-auto space-y-1 pr-1">
              {files.map((file, index) => {
                const FileIcon = getFileIcon(file.type);
                return (
                  <div key={index} className="flex items-center justify-between p-2 bg-white border border-green-100 rounded-lg group">
                    <div className="flex items-center gap-2 overflow-hidden">
                      <FileIcon className="h-4 w-4 text-green-600 flex-shrink-0" />
                      <span className="text-xs font-medium text-gray-700 truncate">{file.name}</span>
                    </div>
                    <button 
                      type="button"
                      onClick={(e) => handleRemoveFile(index, e)}
                      aria-label={`Remove ${file.name}`}
                      className="shrink-0 p-2 -m-1 text-gray-400 hover:text-red-500 transition-colors"
                    >
                      <XCircle size={16} />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
      {note && <p className="text-xs text-gray-500 mt-1 font-medium">{note}</p>}
      {error && <p className="text-red-600 text-xs font-bold mt-1">{error}</p>}
      {fileError && <p role="alert" className="text-red-600 text-xs font-bold mt-1 break-words">{fileError}</p>}
    </div>
  );
};

export default FileInput;