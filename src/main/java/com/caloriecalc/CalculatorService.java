package com.caloriecalc;

import java.text.DecimalFormat;

public class CalculatorService {
    
    private static final DecimalFormat df = new DecimalFormat("#.##");
    
    /**
     * Calculates BMR using Mifflin-St Jeor equation
     */
    private double calculateBMR(String gender, double weight, double height, int age) {
        double bmr;
        if ("male".equalsIgnoreCase(gender)) {
            bmr = 10 * weight + 6.25 * height - 5 * age + 5;
        } else {
            bmr = 10 * weight + 6.25 * height - 5 * age - 161;
        }
        return bmr;
    }
    
    /**
     * Gets activity multiplier based on activity level
     */
    private double getActivityMultiplier(String activityLevel) {
        return switch (activityLevel.toLowerCase()) {
            case "sedentary" -> 1.2;
            case "lightly active" -> 1.375;
            case "moderately active" -> 1.55;
            case "very active" -> 1.725;
            case "extremely active" -> 1.9;
            default -> 1.2;
        };
    }
    
    /**
     * Gets deficit percentage based on goal
     */
    private double getDeficitPercentage(String goal) {
        return switch (goal.toLowerCase()) {
            case "aggressive cut" -> 0.25;
            case "moderate cut" -> 0.15;
            case "recomp" -> 0.0;
            default -> 0.15;
        };
    }
    
    /**
     * Main calculation method called from JavaScript
     * @param gender "male" or "female"
     * @param age Age in years
     * @param weight Weight in kg
     * @param height Height in cm
     * @param activityLevel Activity level string
     * @param goal Goal string (Aggressive Cut, Moderate Cut, Recomp)
     * @return JSON string with calories, protein, carbs, fats (all in grams)
     */
    public String calculate(String gender, int age, double weight, double height, 
                           String activityLevel, String goal) {
        try {
            // Calculate BMR
            double bmr = calculateBMR(gender, weight, height, age);
            
            // Calculate TDEE
            double activityMultiplier = getActivityMultiplier(activityLevel);
            double tdee = bmr * activityMultiplier;
            
            // Calculate target calories with deficit
            double deficitPercentage = getDeficitPercentage(goal);
            double targetCalories = tdee * (1 - deficitPercentage);
            
            // Calculate Gymrat Macro Split
            // Protein: 2.2g per kg body weight
            double proteinGrams = 2.2 * weight;
            double proteinCalories = proteinGrams * 4;
            
            // Fat: 25% of total calories
            double fatCalories = targetCalories * 0.25;
            double fatGrams = fatCalories / 9;
            
            // Carbs: Remaining calories
            double carbCalories = targetCalories - proteinCalories - fatCalories;
            double carbGrams = carbCalories / 4;
            
            // Format and return JSON
            return String.format(
                "{\"calories\":%s,\"protein\":%s,\"carbs\":%s,\"fats\":%s}",
                df.format(targetCalories),
                df.format(proteinGrams),
                df.format(carbGrams),
                df.format(fatGrams)
            );
        } catch (Exception e) {
            return String.format("{\"error\":\"%s\"}", e.getMessage());
        }
    }
}


