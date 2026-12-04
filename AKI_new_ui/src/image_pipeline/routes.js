/**
 * Dedicated route definitions for the Explore CNNs / Image Pipeline module.
 * Imported once in src/router/index.js so all image pipeline routing stays isolated here.
 */
export const imagePipelineRoutes = [
  {
    path: '/image-pipeline',
    name: 'ImagePipelineUpload',
    component: () => import('./views/ImageUploadView.vue')
  },
  {
    path: '/image-pipeline/preview',
    name: 'ImagePipelinePreview',
    component: () => import('./views/ImageDatasetPreviewView.vue')
  },
  {
    path: '/image-pipeline/cleaning',
    name: 'ImagePipelineCleaning',
    component: () => import('./views/ImageCleaningView.vue')
  },
  {
    path: '/image-pipeline/filtering',
    name: 'ImagePipelineFiltering',
    component: () => import('./views/ImageFilteringView.vue')
  },
  {
    path: '/image-pipeline/process',
    name: 'ImagePipelineProcess',
    component: () => import('./views/ImagePreprocessView.vue')
  },
  {
    path: '/image-pipeline/training',
    name: 'ImagePipelineTraining',
    component: () => import('./views/ImageTrainingView.vue')
  },
  {
    path: '/image-pipeline/xai',
    name: 'ImagePipelineXAI',
    component: () => import('./views/ImagePredictXAIView.vue')
  }
]

export default imagePipelineRoutes
