import { useNetInfo } from '@react-native-community/netinfo';

// online = холбогдсон БА интернэт бодитоор хүрэх боломжтой.
// null (эхний probe хараахан дуусаагүй) үед online гэж үзнэ — offline руу дэмий шилжүүлэхгүй.
export function useOnlineStatus(): boolean {
  const { isConnected, isInternetReachable } = useNetInfo();
  return isConnected !== false && isInternetReachable !== false;
}
