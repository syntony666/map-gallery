import type {
  AreaDataResponse,
  AreaListDataResponse,
  BatchDeletePhotosRequest,
  CollectionDataResponse,
  CollectionListDataResponse,
  CollectionPhotosRequest,
  CreateCollectionRequest,
  CreatePhotoRequest,
  PhotoDataResponse,
  PhotoListDataResponse,
  UpdateAreaContentRequest,
  UpdateCollectionRequest,
  UpdatePhotoRequest,
  UploadImageDataResponse,
} from "@map-gallery/shared";
import { isUploadedImage } from "@map-gallery/shared";

import type {
  Area,
  Collection,
  GetPhotosQuery,
  Photo,
  PhotoDetail,
} from "../types/gallery.type";
import { API_BASE } from "./api-base";
import { requestData } from "./api-client";
import { toArea, toCollection, toPhoto, toPhotoDetail } from "./mappers";

export type PhotoListResult = {
  photos: Photo[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

function toSearchParams(
  values: Record<string, string | number | undefined>,
): string {
  const params = new URLSearchParams();

  for (const [key, value] of Object.entries(values)) {
    if (value === undefined || value === "") {
      continue;
    }

    params.set(key, String(value));
  }

  const query = params.toString();

  return query ? `?${query}` : "";
}

async function getAreaById(areaId: string): Promise<Area> {
  const areaResponse = await requestData<AreaDataResponse>(
    `${API_BASE}/areas/${areaId}`,
  );

  return toArea(areaResponse);
}

async function getCollectionsByAreaId(areaId: string): Promise<Collection[]> {
  const collectionsResponse = await requestData<CollectionListDataResponse>(
    `${API_BASE}/collections?areaId=${areaId}`,
  );

  return collectionsResponse.items.map(toCollection);
}

async function getPhotoById(photoId: string): Promise<PhotoDetail> {
  const photoResponse = await requestData<PhotoDataResponse>(
    `${API_BASE}/photos/${photoId}`,
  );

  return toPhotoDetail(photoResponse);
}

async function getAreas(): Promise<Area[]> {
  const response = await requestData<AreaListDataResponse>(`${API_BASE}/areas`);

  return response.items.map(toArea);
}

async function updateAreaContent(
  areaId: string,
  payload: UpdateAreaContentRequest,
): Promise<void> {
  await requestData(`${API_BASE}/areas/${areaId}/content`, {
    method: "PATCH",
    body: payload,
  });
}

async function getPhotos(query: GetPhotosQuery = {}): Promise<PhotoListResult> {
  const response = await requestData<PhotoListDataResponse>(
    `${API_BASE}/photos${toSearchParams({
      areaId: query.areaId,
      collectionId: query.collectionId,
      keyword: query.keyword,
      sort: query.sort,
      page: query.page,
      limit: query.limit,
    })}`,
  );

  return {
    photos: response.items.map(toPhoto),
    page: response.pagination.page,
    limit: response.pagination.limit,
    total: response.pagination.total,
    totalPages: response.pagination.totalPages,
  };
}

async function deletePhotos(photoIds: string[]): Promise<void> {
  await requestData(`${API_BASE}/photos/batch-delete`, {
    method: "POST",
    body: { photoIds } satisfies BatchDeletePhotosRequest,
  });
}

async function uploadImage(image: Blob): Promise<UploadImageDataResponse> {
  const formData = new FormData();
  formData.set("file", image, "photo.webp");

  return requestData<UploadImageDataResponse>(`${API_BASE}/uploads`, {
    method: "POST",
    body: formData,
  });
}

async function deleteUpload(
  image: string,
  options: { keepalive?: boolean } = {},
): Promise<void> {
  const name = image.split("/").pop();

  if (!isUploadedImage(image) || !name) {
    return;
  }

  await requestData(`${API_BASE}/uploads/${name}`, {
    method: "DELETE",
    keepalive: options.keepalive,
  });
}

async function createPhoto(payload: CreatePhotoRequest): Promise<PhotoDetail> {
  const response = await requestData<PhotoDataResponse>(`${API_BASE}/photos`, {
    method: "POST",
    body: payload,
  });

  return toPhotoDetail(response);
}

async function updatePhoto(
  photoId: string,
  payload: UpdatePhotoRequest,
): Promise<PhotoDetail> {
  const response = await requestData<PhotoDataResponse>(
    `${API_BASE}/photos/${photoId}`,
    {
      method: "PATCH",
      body: payload,
    },
  );

  return toPhotoDetail(response);
}

async function createCollection(
  payload: CreateCollectionRequest,
): Promise<Collection> {
  const response = await requestData<CollectionDataResponse>(
    `${API_BASE}/collections`,
    {
      method: "POST",
      body: payload,
    },
  );

  return toCollection(response);
}

async function updateCollection(
  collectionId: string,
  payload: UpdateCollectionRequest,
): Promise<Collection> {
  const response = await requestData<CollectionDataResponse>(
    `${API_BASE}/collections/${collectionId}`,
    {
      method: "PATCH",
      body: payload,
    },
  );
  return toCollection(response);
}

async function deleteCollection(collectionId: string): Promise<void> {
  await requestData(`${API_BASE}/collections/${collectionId}`, {
    method: "DELETE",
  });
}

async function addPhotosToCollection(
  payload: CollectionPhotosRequest,
): Promise<Collection> {
  const response = await requestData<CollectionDataResponse>(
    `${API_BASE}/collection-photos`,
    { method: "POST", body: payload },
  );
  return toCollection(response);
}

async function removePhotosFromCollection(
  payload: CollectionPhotosRequest,
): Promise<Collection> {
  const response = await requestData<CollectionDataResponse>(
    `${API_BASE}/collection-photos/batch-delete`,
    { method: "POST", body: payload },
  );
  return toCollection(response);
}

export const galleryStore = {
  getAreas,
  getAreaById,
  getCollectionsByAreaId,
  getPhotoById,
  getPhotos,
  deletePhotos,
  uploadImage,
  deleteUpload,
  createPhoto,
  updatePhoto,
  updateAreaContent,
  createCollection,
  updateCollection,
  deleteCollection,
  addPhotosToCollection,
  removePhotosFromCollection,
};
