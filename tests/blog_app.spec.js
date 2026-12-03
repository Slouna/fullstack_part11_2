const {test, expect, beforeEach, describe} = require('@playwright/test')
const { log } = require('console')
const { link } = require('fs')


describe('Blog app', () => {
    beforeEach(async ({ page, request }) => {
      await request.post('http://localhost:3003/api/testing/reset')
      await request.post('http://localhost:3003/api/users', {
        data: {
          name: 'Matti Luukkainen',
          username: 'mluukkai',
          password: 'salainen'
        }
      })
      await request.post('http://localhost:3003/api/users', {
        data: {
          name: 'Timo Testaaja',
          username: 'testeri',
          password: 'testeri'
        }
      })
  
      await page.goto('http://localhost:5173')
    })

    const logIn = async (page, username, password) => {
        //console.log(username, password)
        await page.goto('http://localhost:5173/login')
        
        //await page.getByRole('button', { name: 'login' }).click()
        const textboxes = await page.getByRole('textbox').all()
        await expect(page.getByLabel('Username')).toBeVisible()

        await page.getByLabel('Username').fill(username)
        await page.getByLabel('Password').fill(password)
    
       
        await page.getByRole('button', { name: 'login' }).click()

       
    }

    const logOut = async (page) => {

        await page.getByRole('button', { name: 'Log out' }).click()
        
        await expect(
            page.getByText( 'Log in' )
        ).toBeVisible()
    }

    const createBlog = async (page, title, author, url) => {
        await page.getByRole('link', { name: 'New blog' }).click()
        await page.getByLabel('Title').fill(title)
        await page.getByLabel('Author').fill(author)
        await page.getByLabel('URL').fill(url)
        await page.getByRole('button', { name: 'Create' }).click()
    }
  
    test('Login form is shown', async ({ page }) => {
        await page.goto('http://localhost:5173/login')

        const locator = page.getByText('Login page')
        await expect(locator).toBeVisible()
        
        await expect(page.getByLabel('Username')).toBeVisible()
        await expect(page.getByLabel('Password')).toBeVisible()

    })

    describe('Login', () => {

        test('succeeds with correct credentials', async ({ page }) => {

            await logIn(page, 'mluukkai', 'salainen')
          
            await expect(page.getByText('Matti Luukkainen logged in')).toBeVisible()
        })
    
        test('fails with wrong credentials', async ({ page }) => {

            await logIn(page, 'mluukkai', 'wrongPassword')
          
            await expect(page.getByText('Wrong username or password')).toBeVisible()
        })
        
        
    })

    describe('When logged in', () => {
        beforeEach(async ({ page }) => {

            await logIn(page, 'mluukkai', 'salainen')
        })
      //ok
        test('a new blog can be created', async ({ page }) => {

            await createBlog(page, 'Test Blog', 'Pasi Bloggaaja', 'example.com')
            await expect(page.getByText('Test Blog by Pasi Bloggaaja')).toBeVisible()
        })

        test('blog can be liked', async ({page}) => {
            await createBlog(page, 'Test Blog', 'Pasi Bloggaaja', 'example.com')

            await page.getByText('Test Blog by Pasi Bloggaaja').click()
            await expect(page.getByText('Likes: 0')).toBeVisible()
            await page.getByRole('button', { name: 'Like' }).click()
            await expect(page.getByText('Likes: 1')).toBeVisible()

        })

        test('blog can be removed', async ({page})=>{
            await createBlog(page, 'Test Blog', 'Pasi Bloggaaja', 'example.com')
            await page.getByText('Test Blog by Pasi Bloggaaja').click()
            page.on('dialog', dialog => dialog.accept());
            await page.getByRole('button', { name: 'Remove' }).click()

            await expect(page.getByText('Test Blog by Pasi Bloggaaja')).toBeHidden()

        })

        //used chat-gpt trying to fix this, it was very unstable
        test('no delete option for other users blogs', async ({ page, browser }) => {
            test.setTimeout(90000)
            await createBlog(page, 'Test Blog', 'Pasi Bloggaaja', 'example.com')

            await page.getByText('Test Blog by Pasi Bloggaaja').click()

            await expect(
                page.getByRole('button', { name: 'Remove' })
            ).toBeVisible()

            
            const context = await browser.newContext()

            try {
                const secondPage = await context.newPage()

                await logIn(secondPage, 'testeri', 'testeri')

                await expect(
                    secondPage.getByText('Timo Testaaja logged in')
                ).toBeVisible()

                await secondPage.getByRole('link', {name: 'Test Blog by Pasi Bloggaaja'}).click()

                await expect(
                    secondPage.getByText('Likes: 0')
                ).toBeVisible()

                await expect(
                    secondPage.getByRole('button', { name: 'Remove' })
                ).toBeHidden()
            } finally {
                await context.close()
            }
        })

      })
})