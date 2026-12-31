import SearchIcon from '@mui/icons-material/Search';
import InputAdornment from '@mui/material/InputAdornment';
import TextField from '@mui/material/TextField';
import { useEffect, useEffectEvent, useState } from 'react';

const DEBOUNCE_MS = 300;

interface Props {
  value: string;
  onSearch: (keyword: string) => void;
}

/** 停止輸入 300 毫秒後才搜尋。 */
export function KeywordField({ value, onSearch }: Props) {
  const [draft, setDraft] = useState(value);
  const [isComposing, setIsComposing] = useState(false);
  const [previousValue, setPreviousValue] = useState(value);

  // 按上一頁或清除篩選時，網址的關鍵字會改變，輸入框要跟著更新
  if (value !== previousValue) {
    setPreviousValue(value);
    if (draft.trim() !== value) setDraft(value);
  }

  const search = useEffectEvent((keyword: string) => {
    if (keyword !== value) onSearch(keyword);
  });

  useEffect(() => {
    // 注音選字期間的內容還不是完整的字，先不搜尋
    if (isComposing) return;
    const timer = setTimeout(() => search(draft.trim()), DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [draft, isComposing]);

  return (
    <TextField
      type="search"
      label="搜尋"
      placeholder="名稱、城市、描述或備註"
      size="small"
      value={draft}
      onChange={({ target }) => setDraft(target.value)}
      onCompositionStart={() => setIsComposing(true)}
      onCompositionEnd={() => setIsComposing(false)}
      slotProps={{
        htmlInput: { maxLength: 100 },
        input: {
          startAdornment: (
            <InputAdornment position="start">
              <SearchIcon />
            </InputAdornment>
          ),
        },
      }}
    />
  );
}
