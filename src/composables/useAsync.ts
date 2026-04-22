import { ref } from "vue";

export const useAsync = () => {
  const loading = ref(false);

  const run = async <T>(task: () => Promise<T>): Promise<T> => {
    loading.value = true;
    try {
      return await task();
    } finally {
      loading.value = false;
    }
  };

  return {
    loading,
    run,
  };
};
