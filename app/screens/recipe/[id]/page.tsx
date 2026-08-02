"use client";
import { APIErrors } from "@/components/error-screens/APIErrors";
import { LoadingScreen } from "@/components/loading/LoadingScreen";
import RecipeActions from "@/components/recipe/RecipeActions";
import { RecipeBadges } from "@/components/recipe/RecipeBadges";
import { RecipeImage } from "@/components/recipe/RecipeImage";
import { RecipeIngredients } from "@/components/recipe/RecipeIngredients";
import { RecipeComments } from "@/components/recipe/RecipeComments";
import { RecipeInstructions } from "@/components/recipe/RecipeInstructions";
import { ServingsSelector } from "@/components/recipe/ServingsSelector";
import { useGlobalContext } from "@/context";
import { useIsOwner } from "@/hooks/useIsOwner";
import { useRecipes } from "@/hooks/useRecipes";
import { getRecipeImage } from "@/lib/utilities/categoryImages";
import { scaleIngredients } from "@/lib/utilities/helperFunction";
import { cn } from "@/lib/utils";
import { RecipeDetail } from "@/types";
import { HeartIcon, StarIcon, MessageCircleIcon, Utensils } from "lucide-react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { use, useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

export default function RecipeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  useSession();

  const { recipeDetails, cacheRecipeDetail, allRecipes, setAllRecipes } =
    useGlobalContext();
  const [loading, setLoading] = useState(true);

  const { handleToggleFavorite } = useRecipes();
  const initialized = useRef(false);
  const [recipe, setRecipe] = useState<RecipeDetail | null>(null);
  const [selectedServings, setSelectedServings] = useState<number>(1);
  const [error, setError] = useState<string | null>(null);

  const [userRating, setUserRating] = useState<number | null>(null);
  const [ratingAverage, setRatingAverage] = useState<number>(0);
  const [ratingCount, setRatingCount] = useState<number>(0);
  const [isRating, setIsRating] = useState(false);
  const router = useRouter();
  const { data: session } = useSession();

  const fetchRecipeDetail = useCallback(
    async (skipCache = false) => {
      const fetchRatings = () => {
        fetch(`/api/recipes/${id}/ratings`)
          .then((res) => (res.ok ? res.json() : null))
          .then((ratingData) => {
            if (ratingData) {
              setUserRating(ratingData.userRating || null);
              setRatingAverage(ratingData.ratingAverage || 0);
              setRatingCount(ratingData.ratingCount || 0);
            }
          })
          .catch(console.error);
      };

      if (!skipCache) {
        const cached = recipeDetails[id];
        if (cached) {
          setRecipe(cached);
          setSelectedServings(cached.servings);
          setRatingAverage(cached.ratingAverage || 0);
          setRatingCount(cached.ratingCount || 0);
          fetchRatings();
          setLoading(false);
          return;
        }
      }

      if (skipCache) {
        setLoading(true);
      }

      try {
        const response = await fetch(`/api/recipes/${id}`);
        const data = await response.json();

        if (!response.ok) {
          setError(data.error || "Failed to load");
          if (response.status === 404) {
            setAllRecipes((prev) =>
              prev.filter((r) => r._id !== id && r.id !== id),
            );
          }
          return;
        }

        const mapped: RecipeDetail = {
          id: data._id,
          _id: data._id,
          title: data.title,
          description: data.description,
          image: getRecipeImage(data.image, data.category),
          category: data.category,
          subCategory: data.subCategory,
          difficulty: data.difficulty,
          timeNeeded: data.timeNeeded,
          servings: data.servings,
          ingredients: data.ingredients,
          instructions: data.instructions,
          isFavorite:
            allRecipes.find((r) => r._id === data._id || r.id === data._id)
              ?.isFavorite ?? data.isFavorite,
          createdBy: data.createdBy,
          favoritesCount: data.favoritesCount,
          ratingAverage: data.ratingAverage || 0,
          ratingCount: data.ratingCount || 0,
        };
        cacheRecipeDetail(id, mapped);
        setRecipe(mapped);
        setSelectedServings(mapped.servings);
        setRatingAverage(data.ratingAverage || 0);
        setRatingCount(data.ratingCount || 0);

        fetchRatings();

        setError(null);
      } catch (error) {
        setError("Something went wrong");
        console.error("Failed to fetch recipe", error);
      } finally {
        setLoading(false);
      }
    },
    [id, recipeDetails, allRecipes, cacheRecipeDetail, setAllRecipes],
  );

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    void fetchRecipeDetail();
  }, [fetchRecipeDetail]);

  useEffect(() => {
    if (!loading && typeof window !== "undefined" && window.location.hash) {
      const hashId = window.location.hash.substring(1);
      setTimeout(() => {
        const el = document.getElementById(hashId);
        if (el) {
          el.scrollIntoView({ behavior: "smooth" });
        }
      }, 100);
    }
  }, [loading]);

  const isOwner = useIsOwner(
    recipe ?? allRecipes.find((r) => r._id === id || r.id === id),
  );

  const isFavorited =
    allRecipes.find((r) => r._id === id || r.id === id)?.isFavorite ?? false;

  const currentFavoritesCount =
    allRecipes.find((r) => r._id === id || r.id === id)?.favoritesCount ??
    recipe?.favoritesCount ??
    0;

  const currentCommentCount =
    allRecipes.find((r) => r._id === id || r.id === id)?.commentCount ??
    recipe?.commentCount ??
    0;

  const handleScrollToReview = () => {
    const el = document.getElementById("rate-and-review");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleRate = async (value: number) => {
    if (!session) {
      toast.error("Please sign in to rate recipes");
      router.push("/screens/sign-in");
      return;
    }

    setIsRating(true);
    try {
      const response = await fetch(`/api/recipes/${id}/ratings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ value }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed to rate");

      setUserRating(data.userRating);
      setRatingAverage(data.ratingAverage);
      setRatingCount(data.ratingCount);
      toast.success(data.message || "Rating saved successfully");

      setAllRecipes((prev) =>
        prev.map((r) =>
          r._id === id || r.id === id
            ? {
                ...r,
                ratingAverage: data.ratingAverage,
                ratingCount: data.ratingCount,
              }
            : r,
        ),
      );
      if (recipe) {
        cacheRecipeDetail(id, {
          ...recipe,
          ratingAverage: data.ratingAverage,
          ratingCount: data.ratingCount,
        });
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Something went wrong";
      toast.error(message);
      console.error("Failed to rate:", err);
    } finally {
      setIsRating(false);
    }
  };

  return (
    <>
      {error ? (
        <APIErrors onRetry={() => void fetchRecipeDetail(true)} />
      ) : loading ? (
        <LoadingScreen />
      ) : recipe ? (
        <div className="min-h-screen bg-background px-6 mb-16 mt-2 md:mt-4">
          <div className="max-w-4xl mx-auto">
            <RecipeImage
              image={recipe.image}
              title={recipe.title}
              favorite={isFavorited}
              recipeId={recipe._id}
              onToggleFavorite={handleToggleFavorite}
            />

            <div className="px-4 md:px-0 py-6 flex flex-col gap-6">
              <div className="flex flex-col gap-3">
                <div className="flex flex-col md:flex-row gap-4 justify-between">
                  <h1 className="whitespace-pre-wrap break-words text-2xl md:text-3xl font-bold text-primary min-w-0 flex-1">
                    {recipe.title}
                  </h1>
                  <RecipeActions
                    recipeId={recipe._id}
                    isOwner={isOwner}
                    variant="detail"
                    className="flex-row"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleScrollToReview}
                  className="flex flex-wrap items-center gap-2 text-xs md:text-sm text-muted-foreground mt-2 mb-2 hover:text-foreground transition-colors cursor-pointer w-fit text-left"
                >
                  {(ratingCount ?? 0) > 0 ? (
                    <span className="flex items-center">
                      <StarIcon className="w-4 h-4 mr-1 text-yellow-400 fill-yellow-400" />
                      {ratingAverage?.toFixed(1)} ({ratingCount})
                    </span>
                  ) : (
                    <span className="flex items-center">
                      <StarIcon className="w-4 h-4 mr-1 text-muted-foreground" />
                      No ratings yet — Rate now
                    </span>
                  )}
                  {(currentFavoritesCount ?? 0) > 0 && (
                    <span className="flex items-center">
                      <span className="mr-2">•</span>
                      <HeartIcon className="w-4 h-4 mr-1 text-red-500 fill-red-500" />
                      {currentFavoritesCount}
                    </span>
                  )}
                  {(currentCommentCount ?? 0) > 0 ? (
                    <span className="flex items-center">
                      <span className="mr-2">•</span>
                      <MessageCircleIcon className="w-4 h-4 mr-1 text-blue-500 fill-blue-500" />
                      {currentCommentCount}
                    </span>
                  ) : (
                    <span className="flex items-center">
                      <span className="mr-2">•</span>
                      <MessageCircleIcon className="w-4 h-4 mr-1 text-muted-foreground" />
                      No comments yet — Comment now
                    </span>
                  )}
                </button>
                <p className="whitespace-pre-wrap break-words text-secondary/80 text-sm md:text-base mt-2">
                  {recipe.description}
                </p>
                <div className="flex flex-col md:flex-row gap-2 md:items-center">
                  <RecipeBadges recipe={recipe} variant="detail" />
                  <ServingsSelector
                    selectedServings={selectedServings}
                    onServingsChange={setSelectedServings}
                  />
                </div>
                {recipe.createdBy?.name && (
                  <p className="text-xs lg:text-sm text-muted-foreground mt-2">
                    Recipe by {recipe.createdBy.name}
                  </p>
                )}
              </div>
              <hr />
              <div className="flex flex-col gap-2">
                <RecipeIngredients
                  ingredients={scaleIngredients(
                    recipe.ingredients,
                    recipe.servings,
                    selectedServings,
                  )}
                />
                {selectedServings !== recipe.servings && (
                  <p className="text-sm text-muted-foreground italic mt-2">
                    Ingredient quantities adjusted for {selectedServings}{" "}
                    servings.
                  </p>
                )}
              </div>
              <hr />
              <RecipeInstructions instructions={recipe.instructions} />
              
              <div className="flex items-center my-6">
                <hr className="flex-grow border-border" />
                <Utensils className="mx-4 text-muted-foreground w-4 h-4 opacity-50" />
                <hr className="flex-grow border-border" />
              </div>
              <div id="rate-and-review" className="flex flex-col gap-4 mt-2">
                <h3 className="text-2xl font-semibold">Rate & Review</h3>
                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-3">
                    <h4 className="text-lg font-medium">Rate this recipe</h4>
                    {(ratingCount ?? 0) > 0 && (
                      <span className="text-sm text-muted-foreground flex items-center">
                        <StarIcon className="w-4 h-4 mr-1 text-yellow-400 fill-yellow-400" />
                        {ratingAverage?.toFixed(1)} ({ratingCount})
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-4 my-1">
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <StarIcon
                          key={star}
                          onClick={() => !isRating && handleRate(star)}
                          className={cn(
                            "w-5 h-5 md:w-6 md:h-6 cursor-pointer transition-transform hover:scale-110",
                            isRating && "opacity-50 cursor-not-allowed",
                            userRating !== null && star <= userRating
                              ? "text-yellow-400 fill-yellow-400"
                              : "text-muted-foreground",
                          )}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <RecipeComments recipeId={recipe._id} />
            </div>
          </div>
        </div>
      ) : (
        <p className="text-center py-12">Recipe not found</p>
      )}
    </>
  );
}
