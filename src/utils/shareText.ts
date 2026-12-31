import { Platform, Share } from 'react-native';

/** 공유 창을 띄운다. 공유 창을 쓸 수 없는 브라우저에서는 글을 복사한다. */
export async function shareText(message: string): Promise<'shared' | 'copied'> {
  if (Platform.OS !== 'web') {
    await Share.share({ message });
    return 'shared';
  }
  try {
    await navigator.share({ text: message });
    return 'shared';
  } catch (error) {
    // 공유 창을 그냥 닫은 경우
    if ((error as Error).name === 'AbortError') return 'shared';
  }
  await navigator.clipboard.writeText(message);
  return 'copied';
}
