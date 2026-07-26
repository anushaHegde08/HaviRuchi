import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { capitalizeFirst } from "@/lib/utilities/helperFunction";
import { cn } from "@/lib/utils";
import {
  closestCenter,
  DndContext,
  DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, MinusCircle, PlusCircle } from "lucide-react";

export interface IngredientFieldProps {
  id: number;
  name: string;
  quantity: number | null;
  unit: string;
  customUnit?: string;
}

interface IngredientFieldsProps {
  fields: IngredientFieldProps[];
  onChange: (fields: IngredientFieldProps[]) => void;
  hasError?: boolean;
  onClearError?: () => void;
}

const UNIT_OPTIONS = [
  "cup",
  "tbsp",
  "tsp",
  "g",
  "kg",
  "ml",
  "l",
  "piece",
  "whole",
  "pinch",
  "sprig",
  "clove",
  "leaf",
  "handful",
  "inch",
  "bunch",
  "to taste",
  "Other",
];

interface SortableItemProps {
  field: IngredientFieldProps;
  index: number;
  hasError: boolean;
  fieldsLength: number;
  updateField: (id: number, updates: Partial<IngredientFieldProps>) => void;
  removeField: (id: number) => void;
}

const SortableItem = ({
  field,
  index,
  hasError,
  fieldsLength,
  updateField,
  removeField,
}: SortableItemProps) => {
  const { attributes, listeners, setNodeRef, transform, transition } =
    useSortable({ id: field.id.toString() });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="flex flex-col sm:flex-row gap-2 w-full items-start sm:items-center"
    >
      <button
        {...attributes}
        {...listeners}
        type="button"
        disabled={fieldsLength === 1}
        className={cn(
          "shrink-0 touch-none mt-2 sm:mt-0 hidden sm:block",
          fieldsLength === 1
            ? "opacity-50 cursor-not-allowed text-muted-foreground/50"
            : "cursor-grab active:cursor-grabbing text-muted-foreground hover:text-primary",
        )}
      >
        <GripVertical className="h-4 w-4" />
      </button>

      {/* Mobile only drag handle and line 1 */}
      <div className="flex flex-row gap-2 items-center w-full sm:w-auto sm:flex-[3]">
        <button
          {...attributes}
          {...listeners}
          type="button"
          disabled={fieldsLength === 1}
          className={cn(
            "shrink-0 touch-none sm:hidden",
            fieldsLength === 1
              ? "opacity-50 cursor-not-allowed text-muted-foreground/50"
              : "cursor-grab active:cursor-grabbing text-muted-foreground hover:text-primary",
          )}
        >
          <GripVertical className="h-4 w-4" />
        </button>
        <div className="relative flex-1 min-w-0">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground font-medium pointer-events-none select-none">
            {index + 1}.
          </span>
          <Input
            placeholder="ex: Grated coconut"
            value={field.name}
            onChange={(e) =>
              updateField(field.id, {
                name: capitalizeFirst(e.target.value),
              })
            }
            className={cn(
              "pl-8 w-full min-w-0 text-sm",
              hasError && !field.name.trim()
                ? "border-destructive focus-visible:ring-destructive"
                : "",
            )}
          />
        </div>

        <Input
          type="number"
          step="0.01"
          placeholder="Qty"
          value={field.quantity ?? ""}
          onChange={(e) => {
            const val = e.target.value;
            updateField(field.id, {
              quantity: val ? parseFloat(val) : null,
            });
          }}
          className={cn(
            "min-w-0 text-sm shrink-0",
            field.unit === "Other" ? "w-14 sm:w-16" : "w-16 sm:w-20",
          )}
        />
      </div>

      {/* Line 2 (Mobile) / Right Side (Desktop): Unit + Custom + Remove */}
      <div className="flex flex-row gap-2 items-center w-full sm:w-auto sm:flex-[2] pl-6 sm:pl-0">
        <div className="flex flex-row gap-2 flex-1 min-w-0">
          <Select
            value={field.unit || "cup"}
            onValueChange={(val) => {
              if (val === "Other") {
                updateField(field.id, { unit: val, customUnit: "" });
              } else {
                updateField(field.id, { unit: val, customUnit: undefined });
              }
            }}
          >
            <SelectTrigger
              className={cn(
                "text-sm shrink-0",
                field.unit === "Other" ? "w-24" : "w-full",
                hasError &&
                  (!field.unit ||
                    (field.unit === "Other" && !field.customUnit?.trim()))
                  ? "border-destructive focus-visible:ring-destructive"
                  : "",
              )}
            >
              <SelectValue placeholder="Unit" />
            </SelectTrigger>
            <SelectContent>
              {UNIT_OPTIONS.map((opt) => (
                <SelectItem key={opt} value={opt}>
                  {opt}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {field.unit === "Other" && (
            <Input
              placeholder="Custom unit"
              value={field.customUnit || ""}
              onChange={(e) =>
                updateField(field.id, {
                  customUnit: capitalizeFirst(e.target.value),
                })
              }
              className={cn(
                "w-full text-sm min-w-0 flex-1",
                hasError && !field.customUnit?.trim()
                  ? "border-destructive focus-visible:ring-destructive"
                  : "",
              )}
            />
          )}
        </div>

        <Button
          variant="ghost"
          className="hover:bg-transparent shrink-0 p-0"
          onClick={() => removeField(field.id)}
          disabled={fieldsLength === 1}
          type="button"
        >
          <MinusCircle className="h-5 w-5" />
        </Button>
      </div>
    </div>
  );
};

export const IngredientFields = ({
  fields,
  onChange,
  hasError = false,
  onClearError,
}: IngredientFieldsProps) => {
  const addField = () => {
    if (onClearError) onClearError();
    const newId =
      fields.length > 0 ? Math.max(...fields.map((f) => f.id)) + 1 : 1;
    onChange([...fields, { id: newId, name: "", quantity: null, unit: "cup" }]);
  };

  const removeField = (id: number) => {
    if (fields.length === 1) return;
    if (onClearError) onClearError();
    onChange(fields.filter((f) => f.id !== id));
  };

  const updateField = (id: number, updates: Partial<IngredientFieldProps>) => {
    if (onClearError) onClearError();
    onChange(fields.map((f) => (f.id === id ? { ...f, ...updates } : f)));
  };

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      const oldIndex = fields.findIndex((f) => f.id.toString() === active.id);
      const newIndex = fields.findIndex((f) => f.id.toString() === over.id);
      onChange(arrayMove(fields, oldIndex, newIndex));
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <label className="flex items-center text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
        Ingredients
      </label>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={fields.map((f) => f.id.toString())}
          strategy={verticalListSortingStrategy}
        >
          {fields.map((field, index) => (
            <SortableItem
              key={field.id}
              field={field}
              index={index}
              hasError={hasError}
              fieldsLength={fields.length}
              updateField={updateField}
              removeField={removeField}
            />
          ))}
        </SortableContext>
      </DndContext>

      <div className="flex justify-start mt-2">
        <Button
          variant="outline"
          className="w-fit py-0 px-2 h-6 text-muted-foreground hover:bg-primary/15 hover:text-foreground"
          onClick={addField}
          type="button"
        >
          <PlusCircle className="h-4 w-4 mr-1" /> Add Ingredient
        </Button>
      </div>
    </div>
  );
};
