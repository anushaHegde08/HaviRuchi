"use client";
import { GlobalContext } from "@/context/globalContext";
import { MOBILE_LOAD_COUNT } from "@/lib/utilities/constatnts";
import { BadgeFilterState, PanelFilterState, FilterMode, defaultBadgeFilters, defaultPanelFilters, RecipeDetail, RecipeItem } from "@/types";
import { ReactNode, useState } from "react";

export function GlobalProvider({ children }: { children: ReactNode }) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [allRecipes, setAllRecipes] = useState<RecipeItem[]>([]);
  const [recipesFetched, setRecipesFetched] = useState(false);
  const [favoritesFetched, setFavoritesFetched] = useState(false);

  const [recipeDetails, setRecipeDetails] = useState<
    Record<string, RecipeDetail>
  >({});

  const cacheRecipeDetail = (id: string, recipe: RecipeDetail) => {
    setRecipeDetails((prev) => ({ ...prev, [id]: recipe }));
  };

  const invalidateRecipeDetail = (id: string) => {
    setRecipeDetails((prev) => {
      const newDetails = { ...prev };
      delete newDetails[id];
      return newDetails;
    });
  };
  const [discoverSearchQuery, setDiscoverSearchQuery] = useState("");
  const [activeFilterMode, setActiveFilterMode] = useState<FilterMode>("none");
  const [badgeFilters, setBadgeFilters] = useState<BadgeFilterState>(defaultBadgeFilters);
  const [panelFilters, setPanelFilters] = useState<PanelFilterState>(defaultPanelFilters);
  const [discoverCurrentPage, setDiscoverCurrentPage] = useState(0);
  const [discoverMobileVisibleCount, setDiscoverMobileVisibleCount] =
    useState(MOBILE_LOAD_COUNT);
  const [pendingCount, setPendingCount] = useState(0);

  const toggleFavorite = (id: string) => {
    setAllRecipes((prev) =>
      prev.map((item) => {
        if (
          item._id.toString() === id.toString() ||
          item.id?.toString() === id.toString()
        ) {
          const wasFavorite = item.isFavorite;
          const newCount = Math.max(
            0,
            (item.favoritesCount || 0) + (wasFavorite ? -1 : 1),
          );
          return {
            ...item,
            isFavorite: !wasFavorite,
            favoritesCount: newCount,
          };
        }
        return item;
      }),
    );

    setRecipeDetails((prev) => {
      const detail = prev[id];
      if (!detail) return prev;
      const wasFavorite = detail.isFavorite;
      const newCount = Math.max(
        0,
        (detail.favoritesCount || 0) + (wasFavorite ? -1 : 1),
      );
      return {
        ...prev,
        [id]: { ...detail, isFavorite: !wasFavorite, favoritesCount: newCount },
      };
    });
  };

  const updateCommentCount = (id: string, delta: number) => {
    setAllRecipes((prev) =>
      prev.map((item) => {
        if (
          item._id.toString() === id.toString() ||
          item.id?.toString() === id.toString()
        ) {
          const newCount = Math.max(0, (item.commentCount || 0) + delta);
          return {
            ...item,
            commentCount: newCount,
          };
        }
        return item;
      }),
    );

    setRecipeDetails((prev) => {
      const detail = prev[id];
      if (!detail) return prev;
      const newCount = Math.max(0, (detail.commentCount || 0) + delta);
      return {
        ...prev,
        [id]: { ...detail, commentCount: newCount },
      };
    });
  };

  return (
    <GlobalContext.Provider
      value={{
        searchOpen,
        setSearchOpen,
        filterOpen,
        setFilterOpen,
        allRecipes,
        setAllRecipes,
        recipesFetched,
        setRecipesFetched,
        favoritesFetched,
        setFavoritesFetched,
        toggleFavorite,
        updateCommentCount,
        recipeDetails,
        cacheRecipeDetail,
        invalidateRecipeDetail,
        discoverSearchQuery,
        setDiscoverSearchQuery,
        activeFilterMode,
        setActiveFilterMode,
        badgeFilters,
        setBadgeFilters,
        panelFilters,
        setPanelFilters,
        discoverCurrentPage,
        setDiscoverCurrentPage,
        discoverMobileVisibleCount,
        setDiscoverMobileVisibleCount,
        pendingCount,
        setPendingCount,
      }}
    >
      {children}
    </GlobalContext.Provider>
  );
}
