import type { Result } from "@/types/api";
import type { LocationCandidate } from "@/types/models";

type Coordinates = {
  latitude: number;
  longitude: number;
};

type UniFailure = {
  errMsg?: string;
};

const buildCandidates = (coordinates: Coordinates): LocationCandidate[] => [
  {
    id: "loc_library",
    name: "东区图书馆",
    address: "校园东区图书馆一楼入口",
    latitude: coordinates.latitude,
    longitude: coordinates.longitude,
  },
  {
    id: "loc_dormitory",
    name: "学生公寓 3 号楼",
    address: "生活区学生公寓 3 号楼楼下",
    latitude: coordinates.latitude + 0.0008,
    longitude: coordinates.longitude + 0.0006,
  },
  {
    id: "loc_playground",
    name: "西区体育馆",
    address: "西区体育馆正门集合点",
    latitude: coordinates.latitude - 0.0007,
    longitude: coordinates.longitude - 0.0005,
  },
];

export const getLocationCandidates = async (): Promise<
  Result<LocationCandidate[]>
> =>
  new Promise((resolve) => {
    uni.getLocation({
      type: "gcj02",
      success: (response) => {
        resolve([
          null,
          buildCandidates({
            latitude: response.latitude,
            longitude: response.longitude,
          }),
        ]);
      },
      fail: (error: UniFailure) => {
        const message =
          error.errMsg?.includes("auth") || error.errMsg?.includes("deny")
            ? "定位权限未开启，请在设置中允许访问位置"
            : "定位失败，请稍后重试或手动输入地址";
        resolve([new Error(message), null]);
      },
    });
  });

export const searchLocationCandidates = (
  keyword: string,
): LocationCandidate[] => {
  const normalizedKeyword = keyword.trim();
  const baseCoordinates = {
    latitude: 31.2304,
    longitude: 121.4737,
  };
  const candidates = buildCandidates(baseCoordinates);
  if (normalizedKeyword.length === 0) {
    return candidates;
  }
  return candidates.filter(
    (candidate) =>
      candidate.name.includes(normalizedKeyword) ||
      candidate.address.includes(normalizedKeyword),
  );
};
