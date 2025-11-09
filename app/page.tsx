'use client'

import { useState } from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { AlertCircle, RefreshCw, Youtube, ChefHat } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'

const DIETARY_RESTRICTIONS = [
  'Vegan',
  'Vegetarian',
  'Gluten-Free',
  'Dairy-Free',
  'Keto',
  'Paleo',
  'Nut-Free',
  'Low-Carb',
  'Pescatarian',
  'Kosher'
]

const CUISINE_PREFERENCES = [
  'Italian',
  'Mexican',
  'Asian',
  'Mediterranean',
  'Indian',
  'American',
  'Thai',
  'Japanese',
  'French',
  'Middle Eastern'
]

const MEAL_COMPLEXITY_OPTIONS = [
  { value: 'quick', label: 'Quick Meals (15-20 min)' },
  { value: 'moderate', label: 'Moderate (30-45 min)' },
  { value: 'elaborate', label: 'Elaborate (1+ hour)' }
]

interface MealData {
  name: string
  type: 'breakfast' | 'lunch' | 'dinner'
  description: string
  video?: {
    title: string
    url: string
    thumbnail: string
    duration: string
    channel: string
  }
}

interface DayPlan {
  breakfast: MealData
  lunch: MealData
  dinner: MealData
}

interface MealPlan {
  day_1: DayPlan
  day_2: DayPlan
  day_3: DayPlan
  day_4: DayPlan
  day_5: DayPlan
}

interface GeneratedPlan {
  meal_plan: MealPlan
  preferences_applied: {
    dietary_restrictions: string[]
    cuisine_preferences: string[]
    complexity: string
  }
  total_meals: number
  generation_status: string
}

function createDefaultDay(): DayPlan {
  const defaultMeal: MealData = {
    name: 'Loading...',
    type: 'breakfast',
    description: 'Loading meal data...',
    video: {
      title: 'Video loading...',
      url: '#',
      thumbnail: '',
      duration: '0:00',
      channel: 'Channel'
    }
  }
  return {
    breakfast: { ...defaultMeal, type: 'breakfast' },
    lunch: { ...defaultMeal, type: 'lunch' },
    dinner: { ...defaultMeal, type: 'dinner' }
  }
}

export default function MealPlannerApp() {
  const [activeTab, setActiveTab] = useState('home')
  const [selectedRestrictions, setSelectedRestrictions] = useState<string[]>([])
  const [selectedCuisines, setSelectedCuisines] = useState<string[]>([])
  const [complexity, setComplexity] = useState('moderate')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [mealPlan, setMealPlan] = useState<GeneratedPlan | null>(null)
  const [regeneratingDay, setRegeneratingDay] = useState<string | null>(null)
  const [regeneratingMeal, setRegeneratingMeal] = useState<string | null>(null)

  const handleRestrictionToggle = (restriction: string) => {
    setSelectedRestrictions(prev =>
      prev.includes(restriction)
        ? prev.filter(r => r !== restriction)
        : [...prev, restriction]
    )
  }

  const handleCuisineToggle = (cuisine: string) => {
    setSelectedCuisines(prev =>
      prev.includes(cuisine)
        ? prev.filter(c => c !== cuisine)
        : [...prev, cuisine]
    )
  }

  const generateMealPlan = async () => {
    if (selectedRestrictions.length === 0 || selectedCuisines.length === 0) {
      setError('Please select at least one dietary restriction and cuisine preference')
      return
    }

    setLoading(true)
    setError('')

    try {
      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `Generate a personalized 5-day meal plan with the following preferences:
- Dietary Restrictions: ${selectedRestrictions.join(', ')}
- Cuisine Preferences: ${selectedCuisines.join(', ')}
- Meal Complexity: ${MEAL_COMPLEXITY_OPTIONS.find(o => o.value === complexity)?.label}

IMPORTANT: For EACH of the 15 meals (breakfast, lunch, dinner for 5 days), you MUST include:
1. name (string): Meal name
2. description (string): Brief recipe description
3. type (string): 'breakfast', 'lunch', or 'dinner'
4. video (object): REQUIRED - YouTube recipe video details with these exact fields:
   - title (string): YouTube video title
   - url (string): Full YouTube video URL (e.g., https://www.youtube.com/watch?v=...)
   - thumbnail (string): Thumbnail image URL
   - duration (string): Video duration (e.g., "12:45")
   - channel (string): Channel name

Return VALID JSON with structure:
{
  "day_1": { "breakfast": {...}, "lunch": {...}, "dinner": {...} },
  "day_2": { "breakfast": {...}, "lunch": {...}, "dinner": {...} },
  "day_3": { "breakfast": {...}, "lunch": {...}, "dinner": {...} },
  "day_4": { "breakfast": {...}, "lunch": {...}, "dinner": {...} },
  "day_5": { "breakfast": {...}, "lunch": {...}, "dinner": {...} }
}`,
          agent_id: '68fd263d71c6b27d6c8eb80f'
        })
      })

      const data = await response.json()

      if (data.success && data.response) {
        try {
          const parsedMealPlan = typeof data.response === 'string'
            ? JSON.parse(data.response)
            : data.response

          // Extract meal plan data - handle nested structure
          let mealPlanData = parsedMealPlan.meal_plan || parsedMealPlan.result?.meal_plan || parsedMealPlan

          // Ensure all 5 days exist with proper structure
          const validMealPlan: MealPlan = {
            day_1: mealPlanData.day_1 || mealPlanData.day1 || createDefaultDay(),
            day_2: mealPlanData.day_2 || mealPlanData.day2 || createDefaultDay(),
            day_3: mealPlanData.day_3 || mealPlanData.day3 || createDefaultDay(),
            day_4: mealPlanData.day_4 || mealPlanData.day4 || createDefaultDay(),
            day_5: mealPlanData.day_5 || mealPlanData.day5 || createDefaultDay()
          }

          setMealPlan({
            meal_plan: validMealPlan,
            preferences_applied: {
              dietary_restrictions: selectedRestrictions,
              cuisine_preferences: selectedCuisines,
              complexity
            },
            total_meals: 15,
            generation_status: 'success'
          })
          setActiveTab('dashboard')
        } catch (parseErr) {
          setError('Error parsing meal plan data. Please try again.')
          console.error('Parse error:', parseErr)
        }
      } else {
        setError('Failed to generate meal plan. Please try again.')
      }
    } catch (err) {
      setError('Error generating meal plan. Please try again.')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const regenerateMeal = async (day: string, mealType: 'breakfast' | 'lunch' | 'dinner') => {
    setRegeneratingMeal(`${day}-${mealType}`)

    try {
      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `Generate a single ${mealType} meal for the following preferences:
- Dietary Restrictions: ${selectedRestrictions.join(', ')}
- Cuisine Preferences: ${selectedCuisines.join(', ')}
- Meal Complexity: ${MEAL_COMPLEXITY_OPTIONS.find(o => o.value === complexity)?.label}

Return VALID JSON with these REQUIRED fields:
{
  "name": "Meal name",
  "type": "${mealType}",
  "description": "Brief recipe description",
  "video": {
    "title": "YouTube video title",
    "url": "https://www.youtube.com/watch?v=...",
    "thumbnail": "Thumbnail URL",
    "duration": "12:45",
    "channel": "Channel name"
  }
}`,
          agent_id: '68fd263d71c6b27d6c8eb80f'
        })
      })

      const data = await response.json()

      if (data.success && data.response && mealPlan) {
        const newMeal = typeof data.response === 'string'
          ? JSON.parse(data.response)
          : data.response

        const dayKey = `day_${day.split('_')[1]}`
        setMealPlan({
          ...mealPlan,
          meal_plan: {
            ...mealPlan.meal_plan,
            [dayKey]: {
              ...mealPlan.meal_plan[dayKey as keyof MealPlan],
              [mealType]: newMeal
            }
          }
        })
      }
    } catch (err) {
      console.error('Error regenerating meal:', err)
    } finally {
      setRegeneratingMeal(null)
    }
  }

  const regenerateDay = async (dayNum: number) => {
    const dayKey = `day_${dayNum}`
    setRegeneratingDay(dayKey)

    try {
      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `Generate 3 meals (breakfast, lunch, dinner) for day ${dayNum} with the following preferences:
- Dietary Restrictions: ${selectedRestrictions.join(', ')}
- Cuisine Preferences: ${selectedCuisines.join(', ')}
- Meal Complexity: ${MEAL_COMPLEXITY_OPTIONS.find(o => o.value === complexity)?.label}

Return VALID JSON with this exact structure. Each meal MUST include a video object:
{
  "breakfast": {
    "name": "Meal name",
    "type": "breakfast",
    "description": "Brief recipe description",
    "video": {
      "title": "YouTube video title",
      "url": "https://www.youtube.com/watch?v=...",
      "thumbnail": "Thumbnail URL",
      "duration": "12:45",
      "channel": "Channel name"
    }
  },
  "lunch": {
    "name": "Meal name",
    "type": "lunch",
    "description": "Brief recipe description",
    "video": {
      "title": "YouTube video title",
      "url": "https://www.youtube.com/watch?v=...",
      "thumbnail": "Thumbnail URL",
      "duration": "12:45",
      "channel": "Channel name"
    }
  },
  "dinner": {
    "name": "Meal name",
    "type": "dinner",
    "description": "Brief recipe description",
    "video": {
      "title": "YouTube video title",
      "url": "https://www.youtube.com/watch?v=...",
      "thumbnail": "Thumbnail URL",
      "duration": "12:45",
      "channel": "Channel name"
    }
  }
}`,
          agent_id: '68fd263d71c6b27d6c8eb80f'
        })
      })

      const data = await response.json()

      if (data.success && data.response && mealPlan) {
        const newDay = typeof data.response === 'string'
          ? JSON.parse(data.response)
          : data.response

        setMealPlan({
          ...mealPlan,
          meal_plan: {
            ...mealPlan.meal_plan,
            [dayKey]: newDay
          }
        })
      }
    } catch (err) {
      console.error('Error regenerating day:', err)
    } finally {
      setRegeneratingDay(null)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-green-50 to-white">
      <div className="max-w-6xl mx-auto p-4 md:p-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-2">
            <ChefHat className="w-8 h-8 text-green-600" />
            <h1 className="text-4xl font-bold text-gray-900">Meal Planner</h1>
          </div>
          <p className="text-gray-600">Create personalized 5-day meal plans with recipe videos</p>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="home">Preferences</TabsTrigger>
            <TabsTrigger value="dashboard" disabled={!mealPlan}>Meal Plan</TabsTrigger>
          </TabsList>

          {/* Home Tab - Preferences Form */}
          <TabsContent value="home" className="mt-6">
            <Card className="border-0 shadow-lg">
              <CardHeader className="bg-gradient-to-r from-green-50 to-emerald-50 border-b">
                <CardTitle>Customize Your Meal Plan</CardTitle>
                <CardDescription>Tell us your preferences to generate a personalized plan</CardDescription>
              </CardHeader>

              <CardContent className="pt-6 space-y-6">
                {error && (
                  <Alert className="border-red-200 bg-red-50">
                    <AlertCircle className="h-4 w-4 text-red-600" />
                    <AlertDescription className="text-red-800">{error}</AlertDescription>
                  </Alert>
                )}

                {/* Dietary Restrictions Section */}
                <div className="space-y-3">
                  <Label className="text-base font-semibold text-gray-900">Dietary Restrictions</Label>
                  <p className="text-sm text-gray-600 mb-3">Select all that apply</p>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    {DIETARY_RESTRICTIONS.map(restriction => (
                      <div key={restriction} className="flex items-center space-x-2">
                        <Checkbox
                          id={restriction}
                          checked={selectedRestrictions.includes(restriction)}
                          onCheckedChange={() => handleRestrictionToggle(restriction)}
                          className="border-gray-300"
                        />
                        <Label htmlFor={restriction} className="font-normal cursor-pointer text-gray-700">
                          {restriction}
                        </Label>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Cuisine Preferences Section */}
                <div className="space-y-3 pt-4 border-t">
                  <Label className="text-base font-semibold text-gray-900">Cuisine Preferences</Label>
                  <p className="text-sm text-gray-600 mb-3">Select at least one cuisine type</p>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    {CUISINE_PREFERENCES.map(cuisine => (
                      <div key={cuisine} className="flex items-center space-x-2">
                        <Checkbox
                          id={cuisine}
                          checked={selectedCuisines.includes(cuisine)}
                          onCheckedChange={() => handleCuisineToggle(cuisine)}
                          className="border-gray-300"
                        />
                        <Label htmlFor={cuisine} className="font-normal cursor-pointer text-gray-700">
                          {cuisine}
                        </Label>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Meal Complexity Section */}
                <div className="space-y-3 pt-4 border-t">
                  <Label className="text-base font-semibold text-gray-900">Meal Complexity</Label>
                  <Select value={complexity} onValueChange={setComplexity}>
                    <SelectTrigger className="bg-white border-gray-300">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {MEAL_COMPLEXITY_OPTIONS.map(option => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Generate Button */}
                <div className="pt-6 border-t">
                  <Button
                    onClick={generateMealPlan}
                    disabled={loading}
                    className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-6 rounded-lg text-lg"
                  >
                    {loading ? 'Generating Your Meal Plan...' : 'Generate Meal Plan'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Dashboard Tab - Meal Plan Display */}
          <TabsContent value="dashboard" className="mt-6">
            {mealPlan && (
              <div className="space-y-4">
                {/* Summary Card */}
                <Card className="border-0 shadow-lg bg-gradient-to-r from-green-600 to-emerald-600">
                  <CardContent className="pt-6 text-white">
                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <p className="text-green-100 text-sm">Total Meals</p>
                        <p className="text-3xl font-bold">{mealPlan.total_meals}</p>
                      </div>
                      <div>
                        <p className="text-green-100 text-sm">Dietary Restrictions</p>
                        <p className="text-sm font-semibold line-clamp-2">{mealPlan.preferences_applied.dietary_restrictions.join(', ')}</p>
                      </div>
                      <div>
                        <p className="text-green-100 text-sm">Cuisines</p>
                        <p className="text-sm font-semibold line-clamp-2">{mealPlan.preferences_applied.cuisine_preferences.join(', ')}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Days Accordion */}
                <Accordion type="single" collapsible className="space-y-3">
                  {[1, 2, 3, 4, 5].map(dayNum => {
                    const dayKey = `day_${dayNum}` as keyof MealPlan
                    const dayData = mealPlan.meal_plan[dayKey]
                    const isRegenerating = regeneratingDay === dayKey

                    // Skip if day data doesn't exist
                    if (!dayData) return null

                    const breakfast = dayData.breakfast || { name: 'Loading...', description: '', type: 'breakfast' }
                    const lunch = dayData.lunch || { name: 'Loading...', description: '', type: 'lunch' }
                    const dinner = dayData.dinner || { name: 'Loading...', description: '', type: 'dinner' }

                    return (
                      <Card key={dayNum} className="border-0 shadow-md overflow-hidden">
                        <Accordion type="single" collapsible>
                          <AccordionItem value={`day${dayNum}`} className="border-0">
                            <AccordionTrigger className="px-6 py-4 bg-gradient-to-r from-gray-50 to-gray-100 hover:from-gray-100 hover:to-gray-150 border-b">
                              <div className="flex items-center justify-between w-full text-left">
                                <div>
                                  <h3 className="text-lg font-semibold text-gray-900">Day {dayNum}</h3>
                                </div>
                                {isRegenerating && (
                                  <div className="flex items-center gap-2 mr-2">
                                    <RefreshCw className="w-4 h-4 animate-spin text-green-600" />
                                  </div>
                                )}
                              </div>
                            </AccordionTrigger>
                            <AccordionContent className="p-0">
                              <div className="space-y-4 p-6 bg-white">
                                {/* Breakfast */}
                                <MealCard
                                  meal={breakfast}
                                  mealType="breakfast"
                                  isRegenerating={regeneratingMeal === `${dayKey}-breakfast`}
                                  onRegenerate={() => regenerateMeal(dayKey, 'breakfast')}
                                />

                                <div className="h-px bg-gray-200" />

                                {/* Lunch */}
                                <MealCard
                                  meal={lunch}
                                  mealType="lunch"
                                  isRegenerating={regeneratingMeal === `${dayKey}-lunch`}
                                  onRegenerate={() => regenerateMeal(dayKey, 'lunch')}
                                />

                                <div className="h-px bg-gray-200" />

                                {/* Dinner */}
                                <MealCard
                                  meal={dinner}
                                  mealType="dinner"
                                  isRegenerating={regeneratingMeal === `${dayKey}-dinner`}
                                  onRegenerate={() => regenerateMeal(dayKey, 'dinner')}
                                />

                                {/* Regenerate Day Button */}
                                <div className="pt-4 border-t">
                                  <Button
                                    onClick={() => regenerateDay(dayNum)}
                                    disabled={isRegenerating}
                                    variant="outline"
                                    className="w-full border-green-300 text-green-700 hover:bg-green-50"
                                  >
                                    <RefreshCw className="w-4 h-4 mr-2" />
                                    {isRegenerating ? 'Regenerating Day...' : 'Regenerate Day'}
                                  </Button>
                                </div>
                              </div>
                            </AccordionContent>
                          </AccordionItem>
                        </Accordion>
                      </Card>
                    )
                  })}
                </Accordion>

                {/* Generate New Plan Button */}
                <Button
                  onClick={() => setActiveTab('home')}
                  variant="outline"
                  className="w-full border-green-300 text-green-700 hover:bg-green-50 py-6"
                >
                  Generate New Plan
                </Button>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}

interface MealCardProps {
  meal: MealData
  mealType: 'breakfast' | 'lunch' | 'dinner'
  isRegenerating: boolean
  onRegenerate: () => void
}

function MealCard({ meal, mealType, isRegenerating, onRegenerate }: MealCardProps) {
  const mealLabels = {
    breakfast: 'Breakfast',
    lunch: 'Lunch',
    dinner: 'Dinner'
  }

  return (
    <div className="space-y-3">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-1">
            {mealLabels[mealType]}
          </p>
          <h4 className="text-xl font-bold text-gray-900">{meal.name}</h4>
        </div>
        <Button
          onClick={onRegenerate}
          disabled={isRegenerating}
          variant="ghost"
          size="sm"
          className="text-gray-500 hover:text-green-600"
        >
          <RefreshCw className={`w-4 h-4 ${isRegenerating ? 'animate-spin' : ''}`} />
        </Button>
      </div>

      <p className="text-gray-700 text-sm leading-relaxed">{meal.description}</p>

      {meal.video && (
        <a
          href={meal.video.url}
          target="_blank"
          rel="noopener noreferrer"
          className="block mt-3 p-3 bg-red-50 rounded-lg border border-red-200 hover:bg-red-100 transition"
        >
          <div className="flex items-start gap-3">
            <Youtube className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-gray-900 text-sm line-clamp-2">{meal.video.title}</p>
              <p className="text-xs text-gray-600 mt-1">{meal.video.channel}</p>
              <p className="text-xs text-gray-500 mt-0.5">{meal.video.duration}</p>
            </div>
          </div>
        </a>
      )}
    </div>
  )
}
