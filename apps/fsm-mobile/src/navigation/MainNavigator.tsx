import React from 'react';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {Home, CalendarDays, Filter, User} from 'lucide-react-native';
import {colors} from '../theme/tokens';
import HomeScreen from '../screens/home/HomeScreen';
import ProfileSettingsScreen from '../screens/profile/ProfileSettingsScreen';
import EditProfileScreen from '../screens/profile/EditProfileScreen';
import ChangePasswordScreen from '../screens/profile/ChangePasswordScreen';
import OpportunitiesListScreen from '../screens/prebook/OpportunitiesListScreen';
import OpportunityDetailScreen from '../screens/prebook/OpportunityDetailScreen';
import FollowUpHistoryScreen from '../screens/prebook/FollowUpHistoryScreen';
import ScheduleFollowUpScreen from '../screens/prebook/ScheduleFollowUpScreen';
import LogFollowUpScreen from '../screens/prebook/LogFollowUpScreen';
import ConvertToBookingScreen from '../screens/prebook/ConvertToBookingScreen';
import BookingsScreen from '../screens/bookings/BookingsScreen';
import BookingValidationScreen from '../screens/bookings/BookingValidationScreen';
import SmartBookingScreen from '../screens/bookings/SmartBookingScreen';
import OperationalRequirementScreen from '../screens/bookings/OperationalRequirementScreen';
import OperationalPlanScreen from '../screens/bookings/OperationalPlanScreen';
import PlanReviewScreen from '../screens/bookings/PlanReviewScreen';
import PlanReadyScreen from '../screens/bookings/PlanReadyScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

export type MainStackParamList = {
  HomeTabs: undefined;
  ProfileSettings: undefined;
  EditProfile: undefined;
  ChangePassword: undefined;
  OpportunityDetail: { preBookId: string };
  FollowUpHistory: { preBookId: string };
  ScheduleFollowUp: { preBookId: string };
  LogFollowUp: { preBookId: string; followUpId?: string };
  ConvertToBooking: { preBookId: string };
  BookingValidation: { bookingId: string };
  SmartBooking: { bookingId: string };
  OperationalRequirement: { bookingId: string };
  OperationalPlan: { bookingId: string };
  PlanReview: { bookingId: string };
  PlanReady: { bookingId: string };
};

const tabIcon =
  (Icon: React.ComponentType<{size?: number; color?: string}>) =>
  ({color}: {color: string}) => <Icon size={22} color={color} />;

const HomeTabs = () => {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: '#6B7280',
        tabBarLabelStyle: {fontSize: 10},
      }}>
      <Tab.Screen name="Home" component={HomeScreen} options={{tabBarIcon: tabIcon(Home)}} />
      <Tab.Screen name="Bookings" component={BookingsScreen} options={{tabBarIcon: tabIcon(CalendarDays)}} />
      <Tab.Screen name="Pipeline" component={OpportunitiesListScreen} options={{tabBarIcon: tabIcon(Filter)}} />
      <Tab.Screen name="Profile" component={ProfileSettingsScreen} options={{tabBarIcon: tabIcon(User)}} />
    </Tab.Navigator>
  );
};

const MainNavigator = () => {
  return (
    <Stack.Navigator screenOptions={{headerShown: false}}>
      <Stack.Screen name="HomeTabs" component={HomeTabs} />
      <Stack.Screen name="ProfileSettings" component={ProfileSettingsScreen} />
      <Stack.Screen name="EditProfile" component={EditProfileScreen} />
      <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} />
      <Stack.Screen name="OpportunityDetail" component={OpportunityDetailScreen} />
      <Stack.Screen name="FollowUpHistory" component={FollowUpHistoryScreen} />
      <Stack.Screen name="ScheduleFollowUp" component={ScheduleFollowUpScreen} />
      <Stack.Screen name="LogFollowUp" component={LogFollowUpScreen} />
      <Stack.Screen name="ConvertToBooking" component={ConvertToBookingScreen} />
      <Stack.Screen name="BookingValidation" component={BookingValidationScreen} />
      <Stack.Screen name="SmartBooking" component={SmartBookingScreen} />
      <Stack.Screen name="OperationalRequirement" component={OperationalRequirementScreen} />
      <Stack.Screen name="OperationalPlan" component={OperationalPlanScreen} />
      <Stack.Screen name="PlanReview" component={PlanReviewScreen} />
      <Stack.Screen name="PlanReady" component={PlanReadyScreen} />
    </Stack.Navigator>
  );
};

export default MainNavigator;
