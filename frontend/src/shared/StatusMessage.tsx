import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import type { ReactNode } from 'react';

interface Props {
  title: string;
  description?: string;
  action?: ReactNode;
  /** 錯誤訊息使用 alert，讓螢幕閱讀器立即讀出 */
  role?: 'alert';
}

export function StatusMessage({ title, description, action, role }: Props) {
  return (
    <Box role={role} sx={{ textAlign: 'center', py: { xs: 6, md: 10 }, px: 2 }}>
      <Typography variant="h2" component="p">
        {title}
      </Typography>
      {description && (
        <Typography sx={{ mt: 1, color: 'text.secondary' }}>{description}</Typography>
      )}
      {action && <Box sx={{ mt: 3 }}>{action}</Box>}
    </Box>
  );
}
