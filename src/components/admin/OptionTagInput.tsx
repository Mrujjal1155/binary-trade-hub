import React, { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Plus, X } from 'lucide-react';

interface OptionTagInputProps {
  options: string[];
  onChange: (options: string[]) => void;
}

export function OptionTagInput({ options, onChange }: OptionTagInputProps) {
  const [inputValue, setInputValue] = useState('');

  const addOption = () => {
    const val = inputValue.trim();
    if (val) {
      onChange([...options, val]);
      setInputValue('');
    }
  };

  return (
    <div className="space-y-1.5">
      <Label className="text-xs">Options</Label>
      <div className="flex gap-1.5">
        <Input
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          placeholder="Type option & press Add"
          className="bg-secondary/50 border-border/50 h-8 text-xs flex-1"
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              addOption();
            }
          }}
        />
        <Button type="button" variant="outline" size="sm" className="h-8 text-xs px-2.5 border-border/50" onClick={addOption}>
          <Plus className="w-3 h-3 mr-1" /> Add
        </Button>
      </div>
      {options.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {options.map((opt, i) => (
            <span key={i} className="inline-flex items-center gap-1 bg-primary/10 text-primary border border-primary/20 rounded-md px-2 py-0.5 text-[11px]">
              {opt}
              <button type="button" className="hover:text-destructive" onClick={() => onChange(options.filter((_, idx) => idx !== i))}>
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
