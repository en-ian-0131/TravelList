import Box from '@mui/material/Box';
import type { SxProps, Theme } from '@mui/material/styles';
import { useState } from 'react';

interface Props {
  imageUrl: string | null;
  countryCode: string;
  onError?: () => void;
  sx?: SxProps<Theme>;
}

/** 地點照片。沒有照片或載入失敗時，以國碼做成的郵票代替，版面大小不變。 */
export function PlacePhoto({ imageUrl, countryCode, onError, sx }: Props) {
  // 記住「哪個網址」失敗，換成新網址時會自動重新嘗試
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const showImage = imageUrl !== null && imageUrl !== failedUrl;

  return (
    <Box
      sx={
        [
          { aspectRatio: '16 / 10', overflow: 'hidden', bgcolor: '#e6ecf7' },
          ...(Array.isArray(sx) ? (sx as SxProps<Theme>[]) : [sx]),
        ] as SxProps<Theme>
      }
    >
      {showImage ? (
        <Box
          component="img"
          src={imageUrl}
          // 名稱就在照片旁邊，不重複朗讀
          alt=""
          loading="lazy"
          // 不讓圖片來源知道是從哪個頁面載入
          referrerPolicy="no-referrer"
          onError={() => {
            setFailedUrl(imageUrl);
            onError?.();
          }}
          sx={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover' }}
        />
      ) : (
        <Stamp countryCode={countryCode} />
      )}
    </Box>
  );
}

function Stamp({ countryCode }: { countryCode: string }) {
  return (
    <Box aria-hidden sx={{ height: '100%', display: 'grid', placeItems: 'center' }}>
      <Box
        sx={{
          height: '68%',
          aspectRatio: '4 / 5',
          display: 'grid',
          placeItems: 'center',
          bgcolor: 'primary.main',
          color: '#fff',
          fontSize: 'clamp(1.5rem, 5vw, 2.5rem)',
          fontWeight: 700,
          // 白邊加上點狀外框，模擬郵票齒孔
          border: '6px solid #fff',
          outline: '6px dotted #e6ecf7',
          outlineOffset: '-3px',
        }}
      >
        {countryCode}
      </Box>
    </Box>
  );
}
