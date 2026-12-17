import { useEffect, useState } from "react";
import { apiClient } from "../api/adminApi";

export const isExternalUrl = (url) =>
  typeof url === "string" && /^https?:\/\//i.test(url);

export const fetchAuthenticatedObjectUrl = async (rawUrl) => {
  if (!rawUrl) return { url: "", isObjectUrl: false };
  if (isExternalUrl(rawUrl)) return { url: rawUrl, isObjectUrl: false };

  const response = await apiClient.get(rawUrl, { responseType: "blob" });
  const objectUrl = URL.createObjectURL(response.data);
  return { url: objectUrl, isObjectUrl: true };
};

export const openAuthenticatedFile = async (rawUrl) => {
  if (!rawUrl) return;
  if (isExternalUrl(rawUrl)) {
    window.open(rawUrl, "_blank", "noopener,noreferrer");
    return;
  }

  const { url, isObjectUrl } = await fetchAuthenticatedObjectUrl(rawUrl);
  window.open(url, "_blank", "noopener,noreferrer");
  if (isObjectUrl) {
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
};

export const downloadAuthenticatedFile = async (rawUrl, filename) => {
  if (!rawUrl) return;
  const { url, isObjectUrl } = await fetchAuthenticatedObjectUrl(rawUrl);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  if (isObjectUrl) {
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }
};

export const useAuthenticatedFileUrl = (rawUrl) => {
  const [resolvedUrl, setResolvedUrl] = useState(() =>
    isExternalUrl(rawUrl) ? rawUrl : ""
  );

  useEffect(() => {
    if (!rawUrl) {
      setResolvedUrl("");
      return undefined;
    }
    if (isExternalUrl(rawUrl)) {
      setResolvedUrl(rawUrl);
      return undefined;
    }

    let active = true;
    let objectUrl = "";

    apiClient
      .get(rawUrl, { responseType: "blob" })
      .then((response) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(response.data);
        setResolvedUrl(objectUrl);
      })
      .catch(() => {
        if (active) setResolvedUrl("");
      });

    return () => {
      active = false;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [rawUrl]);

  return resolvedUrl;
};
