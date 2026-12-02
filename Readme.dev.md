# Develop and test a local npm module   (!!TEST!!)

Suppose you have two directories:

```text
/code/
    my-project/    # Project using the module
    my-module/     # Module you want to develop
```

### 1. Prepare the module

```bash
cd /code/my-module
npm install
```

Ensure `package.json` contains the correct package name:

```json
{
  "name": "my-module",
  "version": "1.0.0",
  "main": "index.js"
}
```

### 2. Register the local module

```bash
cd /code/my-module
npm link
```

### 3. Link it into your project

```bash
cd /code/my-project
npm link my-module
```

Now `node_modules/my-module` points to your local development directory.

### 4. Develop and test

Start your project normally:

```bash
npm start
```

Edit files in `/code/my-module` and test the changes in `/code/my-project`.

**Note:** Restart your application if Node.js caching prevents changes from being picked up. If the module requires compilation, run its build/watch process as well.
